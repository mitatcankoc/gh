import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { decrypt } from "@/utils/encryption";
import { generateToken } from "@/utils/authenticator";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    const body = await request.json();
    const { account_id } = body;

    if (!account_id) {
      return NextResponse.json(
        { error: "account_id is required" },
        { status: 400 }
      );
    }

    const { data: account, error: accountError } = await supabase
      .from("gpt_accounts")
      .select("account_id, email, authenticator_code, status")
      .eq("account_id", account_id)
      .single();

    if (accountError || !account) {
      return NextResponse.json(
        { error: "Account not found" },
        { status: 404 }
      );
    }

    if ((account as any).status !== "active") {
      return NextResponse.json(
        { error: "Account is not active" },
        { status: 400 }
      );
    }

    if (!(account as any).authenticator_code) {
      return NextResponse.json(
        { error: "This account does not have 2FA configured" },
        { status: 400 }
      );
    }

    const encryptionKey = process.env.ENCRYPTION_KEY;
    if (!encryptionKey) {
      console.error("ENCRYPTION_KEY not configured");
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    let decryptedSecret: string;
    try {
      decryptedSecret = decrypt((account as any).authenticator_code, encryptionKey);
    } catch (error) {
      console.error("Error decrypting authenticator code:", error);
      return NextResponse.json(
        { error: "Failed to decrypt authenticator code" },
        { status: 500 }
      );
    }

    let totpCode: string;
    try {
      totpCode = generateToken(decryptedSecret);
    } catch (error) {
      console.error("Error generating TOTP code:", error);
      return NextResponse.json(
        { error: "Failed to generate 2FA code" },
        { status: 500 }
      );
    }

    const { data: assignment, error: assignmentError } = await supabase
      .from("code_assignments")
      .select("assignment_id")
      .eq("account_id", account_id)
      .maybeSingle();

    let assignmentId: string;

    if (assignment) {
      assignmentId = (assignment as any).assignment_id;
    } else {
      const { data: newAssignment, error: createAssignmentError } =
        await (supabase as any)
          .from("code_assignments")
          .insert({
            account_id: account_id,
            code_id: "00000000-0000-0000-0000-000000000000",
            qr_code_used: false,
            secret_key_revealed: false,
          })
          .select("assignment_id")
          .single();

      if (createAssignmentError || !newAssignment) {
        console.error("Error creating assignment:", createAssignmentError);
        assignmentId = "";
      } else {
        assignmentId = (newAssignment as any).assignment_id;
      }
    }

    // Kaydı günlük limit tablosuna işaretle
    return NextResponse.json({
      success: true,
      code: totpCode,
      assignmentId: assignmentId || null,
      message: "Code claimed successfully",
    });
  } catch (error) {
    console.error("Unexpected error in POST /api/daily-limits/claim:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
