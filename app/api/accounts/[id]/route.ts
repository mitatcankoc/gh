import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { accountUpdateSchema } from '@/utils/validation';
import { encrypt } from '@/utils/encryption';
import { z } from 'zod';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id } = await params;

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: account, error } = await supabase
      .from('gpt_accounts')
      .select('*')
      .eq('account_id', id)
      .single();

    if (error || !account) {
      return NextResponse.json(
        { error: 'Account not found' },
        { status: 404 }
      );
    }

    const { data: userData } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const isAdmin = (userData as any)?.role === 'admin';

    if (!isAdmin) {
      const { password, authenticator_code, ...safeAccount } = account as any;
      return NextResponse.json({
        account: {
          ...safeAccount,
          has_2fa: Boolean(authenticator_code),
        },
      });
    }

    // Admin kullanıcılar için
    const accountData = account as any;
    return NextResponse.json({
      account: {
        ...accountData,
        has_2fa: Boolean(accountData.authenticator_code),
      },
    });
  } catch (error) {
    console.error('Error fetching account:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id } = await params;

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const role = (userData as any)?.role as 'user' | 'admin' | undefined;

    if (userError) {
      console.error('Error fetching user role for update:', userError);
      return NextResponse.json(
        { error: 'Failed to fetch user data' },
        { status: 500 }
      );
    }

    if (role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      );
    }

    const body = await request.json();

    let validatedData: z.infer<typeof accountUpdateSchema>;
    try {
      validatedData = accountUpdateSchema.parse({
        email: body.email,
        password: body.password,
        notes: body.notes,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        );
      }
      throw error;
    }

    const encryptionKey = process.env.ENCRYPTION_KEY;
    if (!encryptionKey) {
      console.error('ENCRYPTION_KEY not configured');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    const updates: Record<string, any> = {
      platform: body.platform,
      game_name: body.game_name,
      website: body.website ?? null,
      status: body.status,
    };

    if (validatedData.email !== undefined) {
      updates.email = validatedData.email;
    }

    if (validatedData.notes !== undefined) {
      updates.notes = validatedData.notes;
    }

    if (validatedData.password !== undefined && validatedData.password !== '') {
      updates.password = encrypt(validatedData.password, encryptionKey);
    }

    if (
      typeof body.authenticator_code === 'string' &&
      body.authenticator_code.trim() !== ''
    ) {
      updates.authenticator_code = encrypt(
        body.authenticator_code,
        encryptionKey
      );
    }

    // Type assertion for dynamic update object - Supabase type inference limitation
    const { data: updatedAccount, error: updateError } = await (supabase as any)
      .from('gpt_accounts')
      .update(updates)
      .eq('account_id', id)
      .select(
        'account_id, platform, game_name, email, website, status, created_at, updated_at'
      )
      .single();

    if (updateError) {
      console.error('Error updating account:', {
        message: (updateError as any)?.message,
        details: (updateError as any)?.details,
        hint: (updateError as any)?.hint,
        code: (updateError as any)?.code,
      });

      const message =
        (updateError as any)?.message || 'Hesap güncellenemedi';

      // Eğer hiç satır güncellenmediyse 404 döndür
      const statusCode =
        (updateError as any)?.code === 'PGRST116' ? 404 : 500;

      return NextResponse.json(
        { error: message },
        { status: statusCode }
      );
    }

    return NextResponse.json({
      account: updatedAccount,
      message: 'Account updated successfully',
    });
  } catch (error) {
    console.error('Unexpected error in PUT /api/accounts/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const { id } = await params;

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userError) {
      console.error('Error fetching user role for delete:', userError);
      return NextResponse.json(
        { error: 'Failed to fetch user data' },
        { status: 500 }
      );
    }

    if ((userData as any)?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      );
    }

    const { error: deleteError } = await supabase
      .from('gpt_accounts')
      .delete()
      .eq('account_id', id);

    if (deleteError) {
      console.error('Error deleting account:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete account' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: 'Account deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Unexpected error in DELETE /api/accounts/[id]:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
