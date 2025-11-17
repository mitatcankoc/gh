import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { code } = await request.json();

    if (!code) {
      return NextResponse.json(
        { error: 'Referral code is required' },
        { status: 400 }
      );
    }

    // Referans kodunu bul
    const { data: referralCode, error: codeError } = await supabase
      .from('referral_codes')
      .select('*')
      .eq('code', code.toUpperCase())
      .single();

    if (codeError || !referralCode) {
      return NextResponse.json(
        { error: 'Referral code not found' },
        { status: 404 }
      );
    }

    // Kod durumunu kontrol et (sadece iptal edilen kodlar reddedilir)
    if ((referralCode as any).status === 'cancelled') {
      return NextResponse.json(
        { error: 'This code has been cancelled' },
        { status: 400 }
      );
    }

    // Expiry date kontrolü
    if ((referralCode as any).expiry_date) {
      const expiryDate = new Date((referralCode as any).expiry_date);
      if (expiryDate < new Date()) {
        return NextResponse.json(
          { error: 'This code has expired' },
          { status: 400 }
        );
      }
    }

    // Kod ile ilişkili assignment'ı bul
    const { data: assignment, error: assignmentError } = await supabase
      .from('code_assignments')
      .select('*, gpt_accounts(*)')
      .eq('code_id', (referralCode as any).code_id)
      .single();

    if (assignmentError || !assignment) {
      return NextResponse.json(
        { error: 'No account assigned to this code' },
        { status: 404 }
      );
    }

    // Kullanım sayısını artır (status'ü değiştirmeden)
    await (supabase as any)
      .from('referral_codes')
      .update({
        current_uses: (referralCode as any).current_uses + 1,
      })
      .eq('code_id', (referralCode as any).code_id);

    return NextResponse.json({
      success: true,
      assignmentId: (assignment as any).assignment_id,
      accountId: (assignment as any).account_id,
      account: (assignment as any).gpt_accounts,
    });
  } catch (error) {
    console.error('Error verifying referral code:', error);
    return NextResponse.json(
      { error: 'Failed to verify referral code' },
      { status: 500 }
    );
  }
}

