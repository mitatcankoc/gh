import { NextRequest, NextResponse } from 'next/server';
import { decrypt } from '@/utils/encryption';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    console.log('=== API CALLED ===');
    console.log('Account ID:', id);

    // Use anon key (RLS is disabled for dev)
    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    const { data: account, error: accountError } = await supabase
      .from('gpt_accounts')
      .select('account_id, email, password, authenticator_code, status, notes, website')
      .eq('account_id', id)
      .single();

    console.log('Query result:', { account, error: accountError });

    if (accountError || !account) {
      console.error('Account not found:', accountError);
      return NextResponse.json(
        { error: 'Account not found', details: accountError?.message },
        { status: 404 }
      );
    }

    // Try to decrypt password if it looks encrypted and key is configured.
    let password = account.password;
    const encryptionKey = process.env.ENCRYPTION_KEY;

    if (typeof password === 'string' && encryptionKey) {
      const parts = password.split(':');
      // Encrypted format: salt:iv:authTag:encryptedData (4 parts, all base64)
      if (parts.length === 4) {
        try {
          password = decrypt(password, encryptionKey);
        } catch (decryptError) {
          console.error(
            'Failed to decrypt account password, falling back to stored value:',
            decryptError
          );
        }
      }
    } else if (!encryptionKey) {
      console.warn('ENCRYPTION_KEY is not set; returning stored password value as-is');
    }

    return NextResponse.json({
      account_id: account.account_id,
      email: account.email,
      password,
      status: account.status,
      notes: account.notes,
      website: account.website,
      has_2fa: Boolean(account.authenticator_code),
    });
  } catch (error) {
    console.error('Unexpected error in GET /api/accounts/[id]/credentials:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
