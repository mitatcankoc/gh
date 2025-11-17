import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

// Referral code oluşturma için schema
const createReferralCodeSchema = z.object({
  code: z.string().length(8).regex(/^[A-Z0-9]+$/).optional(),
  platform: z.enum(['ChatGPT', 'Gemini', 'Claude']),
  game: z.string().min(1, 'Account name is required'),
  max_uses: z.number().int().positive('Max uses must be positive'),
  expiry_date: z.string().optional(),
});

// Benzersiz 8 karakterlik kod oluştur
function generateUniqueCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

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
      console.error('Error fetching user role:', userError);
      return NextResponse.json(
        { error: 'Failed to fetch user data' },
        { status: 500 },
      );
    }

    const isAdmin = (userData as any)?.role === 'admin';

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const platform = searchParams.get('platform');
    const status = searchParams.get('status');
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let query = supabase
      .from('referral_codes')
      .select(
        'code_id, code, platform, game, max_uses, current_uses, expiry_date, status, created_at, updated_at',
        { count: 'exact' },
      );

    if (platform) {
      query = query.eq('platform', platform);
    }

    if (status) {
      query = query.eq('status', status);
    } else if (!isAdmin) {
      query = query.eq('status', 'active');
    }

    query = query.order(sortBy, { ascending: sortOrder === 'asc' }).range(from, to);

    const { data: codes, error: queryError, count } = await query;

    if (queryError) {
      console.error('Error fetching referral codes:', queryError);
      return NextResponse.json(
        { error: 'Failed to fetch referral codes' },
        { status: 500 },
      );
    }

    return NextResponse.json({
      codes: codes || [],
      total: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit),
    });
  } catch (error) {
    console.error('Unexpected error in GET /api/referral-codes:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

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
      console.error('Error fetching user role:', userError);
      return NextResponse.json(
        { error: 'Failed to fetch user data' },
        { status: 500 },
      );
    }

    if ((userData as any)?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Admin access required' },
        { status: 403 },
      );
    }

    const body = await request.json();

    let validatedData: z.infer<typeof createReferralCodeSchema>;
    try {
      validatedData = createReferralCodeSchema.parse(body);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return NextResponse.json(
          { error: 'Validation failed', details: error.issues },
          { status: 400 },
        );
      }
      throw error;
    }

    let code = validatedData.code;
    if (!code) {
      let isUnique = false;
      let attempts = 0;
      const maxAttempts = 10;

      while (!isUnique && attempts < maxAttempts) {
        code = generateUniqueCode();

        const { data: existingCode } = await supabase
          .from('referral_codes')
          .select('code_id')
          .eq('code', code)
          .maybeSingle();

        if (!existingCode) {
          isUnique = true;
        }
        attempts++;
      }

      if (!isUnique) {
        return NextResponse.json(
          { error: 'Failed to generate unique code' },
          { status: 500 },
        );
      }
    } else {
      const { data: existingCode } = await supabase
        .from('referral_codes')
        .select('code_id')
        .eq('code', code)
        .maybeSingle();

      if (existingCode) {
        return NextResponse.json(
          { error: 'Code already exists' },
          { status: 400 },
        );
      }
    }

    const { data: newCode, error: insertError } = await (supabase as any)
      .from('referral_codes')
      .insert({
        code,
        platform: validatedData.platform,
        game: validatedData.game,
        max_uses: validatedData.max_uses,
        current_uses: 0,
        expiry_date: validatedData.expiry_date || null,
        status: 'active',
      })
      .select(
        'code_id, code, platform, game, max_uses, current_uses, expiry_date, status, created_at, updated_at',
      )
      .single();

    if (insertError) {
      console.error('Error creating referral code:', insertError);
      return NextResponse.json(
        { error: 'Failed to create referral code' },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { code: newCode, message: 'Referral code created successfully' },
      { status: 201 },
    );
  } catch (error) {
    console.error('Unexpected error in POST /api/referral-codes:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}

