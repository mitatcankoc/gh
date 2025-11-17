import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { accountSchema } from '@/utils/validation';
import { encrypt } from '@/utils/encryption';
import { z } from 'zod';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user role
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userError) {
      console.error('Error fetching user role:', userError);
      return NextResponse.json(
        { error: 'Failed to fetch user data' },
        { status: 500 }
      );
    }

    const isAdmin = (userData as any)?.role === 'admin';

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const platform = searchParams.get('platform');
    const status = searchParams.get('status');
    const gameName = searchParams.get('game_name');
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    // Calculate pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    // Build query
    let query = supabase
      .from('gpt_accounts')
      .select('account_id, platform, game_name, email, website, status, created_at, updated_at', { count: 'exact' });

    // Apply filters
    if (platform) {
      query = query.eq('platform', platform);
    }

    if (status) {
      query = query.eq('status', status);
    } else if (!isAdmin) {
      // Non-admin users can only see active accounts
      query = query.eq('status', 'active');
    }

    if (gameName) {
      query = query.eq('game_name', gameName);
    }

    // Apply sorting
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    // Apply pagination
    query = query.range(from, to);

    // Execute query
    const { data: accounts, error: queryError, count } = await query;

    if (queryError) {
      console.error('Error fetching accounts:', queryError);
      return NextResponse.json(
        { error: 'Failed to fetch accounts' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      accounts: accounts || [],
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    });

  } catch (error) {
    console.error('Unexpected error in GET /api/accounts:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}


export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user role
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    if (userError) {
      console.error('Error fetching user role:', userError);
      return NextResponse.json(
        { error: 'Failed to fetch user data' },
        { status: 500 }
      );
    }

    // Verify admin role
    if ((userData as any)?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 }
      );
    }

    // Parse and validate request body
    const body = await request.json();
    
    let validatedData;
    try {
      validatedData = accountSchema.parse(body);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 }
        );
      }
      throw error;
    }

    // Get encryption key from environment
    const encryptionKey = process.env.ENCRYPTION_KEY;
    if (!encryptionKey) {
      console.error('ENCRYPTION_KEY not configured');
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      );
    }

    // Encrypt sensitive fields
    const encryptedPassword = encrypt(validatedData.password, encryptionKey);
    
    // Prepare account data
    const accountData: any = {
      platform: body.platform || 'ChatGPT',
      game_name: body.game_name || 'General',
      email: validatedData.email,
      password: encryptedPassword,
      website: body.website || null,
      notes: validatedData.notes || null,
      status: body.status || 'active',
    };

    // Encrypt authenticator_code if provided
    if (body.authenticator_code) {
      accountData.authenticator_code = encrypt(body.authenticator_code, encryptionKey);
    }

    // Insert account into database
    const { data: newAccount, error: insertError } = await supabase
      .from('gpt_accounts')
      .insert(accountData)
      .select('account_id, platform, game_name, email, website, status, created_at, updated_at')
      .single();

    if (insertError) {
      console.error('Error creating account:', insertError);
      return NextResponse.json(
        { error: 'Failed to create account' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { account: newAccount, message: 'Account created successfully' },
      { status: 201 }
    );

  } catch (error) {
    console.error('Unexpected error in POST /api/accounts:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
