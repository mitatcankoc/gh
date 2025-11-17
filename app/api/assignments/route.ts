import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

const createAssignmentSchema = z.object({
  code_id: z.string().uuid('Invalid code ID'),
  account_id: z.string().uuid('Invalid account ID'),
});

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Kimlik doğrulama kontrolü
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Kullanıcı rolünü al
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userError) {
      return NextResponse.json(
        { error: 'Failed to fetch user data' },
        { status: 500 }
      );
    }

    // Admin rolü kontrolü
    if ((userData as any)?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      );
    }

    // Request body'yi parse et ve validate et
    const body = await request.json();

    let validatedData;
    try {
      validatedData = createAssignmentSchema.parse(body);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        );
      }
      throw error;
    }

    // Referral code'u kontrol et
    const { data: referralCode, error: codeError } = await supabase
      .from('referral_codes')
      .select('code_id, code, status, max_uses, current_uses, expiry_date')
      .eq('code_id', validatedData.code_id)
      .single();

    if (codeError || !referralCode) {
      return NextResponse.json(
        { error: 'Referral code not found' },
        { status: 404 }
      );
    }

    // Referral code aktif mi kontrol et
    if ((referralCode as any).status !== 'active') {
      return NextResponse.json(
        { error: 'Referral code is not active' },
        { status: 400 }
      );
    }

    // Maksimum kullanıma ulaşılmış mı kontrol et
    if ((referralCode as any).current_uses >= (referralCode as any).max_uses) {
      return NextResponse.json(
        { error: 'Referral code has reached maximum uses' },
        { status: 400 }
      );
    }

    // Son kullanma tarihi geçmiş mi kontrol et
    const refCode = referralCode as any;
    if (refCode.expiry_date) {
      const expiryDate = new Date(refCode.expiry_date);
      const now = new Date();
      if (expiryDate < now) {
        return NextResponse.json(
          { error: 'Referral code has expired' },
          { status: 400 }
        );
      }
    }

    // GPT account'u kontrol et
    const { data: account, error: accountError } = await supabase
      .from('gpt_accounts')
      .select('account_id, status')
      .eq('account_id', validatedData.account_id)
      .single();

    if (accountError || !account) {
      return NextResponse.json(
        { error: 'GPT account not found' },
        { status: 404 }
      );
    }

    // Account aktif mi kontrol et
    if ((account as any).status !== 'active') {
      return NextResponse.json(
        { error: 'GPT account is not active' },
        { status: 400 }
      );
    }

    // Assignment oluştur
    const { data: newAssignment, error: assignmentError } = await (supabase as any)
      .from('code_assignments')
      .insert({
        code_id: validatedData.code_id,
        account_id: validatedData.account_id,
        qr_code_used: false,
        secret_key_revealed: false,
      })
      .select('assignment_id, code_id, account_id, created_at')
      .single();

    if (assignmentError) {
      console.error('Error creating assignment:', assignmentError);
      return NextResponse.json(
        { error: 'Failed to create assignment' },
        { status: 500 }
      );
    }

    // current_uses artırma ve status güncelleme işi
    // artık verify endpoint'inde (kullanım anında) yapılıyor

    return NextResponse.json(
      {
        assignment: newAssignment,
        message: 'Assignment created successfully',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Unexpected error in POST /api/assignments:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

