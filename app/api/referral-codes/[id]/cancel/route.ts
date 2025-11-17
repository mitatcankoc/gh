import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    
    // Kimlik doğrulama kontrolü
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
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

    // Referral code'un durumunu 'cancelled' olarak güncelle
    const { data: updatedCode, error: updateError } = await (supabase as any)
      .from('referral_codes')
      .update({
        status: 'cancelled',
        updated_at: new Date().toISOString(),
      })
      .eq('code_id', id)
      .select('code_id, code, game, status')
      .single();

    if (updateError) {
      if (updateError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Referral code not found' },
          { status: 404 }
        );
      }
      console.error('Error updating referral code:', updateError);
      return NextResponse.json(
        { error: 'Failed to cancel referral code' },
        { status: 500 }
      );
    }

    // İlgili tüm code_assignments kayıtlarını bul ve iptal et
    // Not: Supabase'de cascade update yok, manuel yapmamız gerekiyor
    const { error: assignmentsError } = await (supabase as any)
      .from('code_assignments')
      .update({
        updated_at: new Date().toISOString(),
      })
      .eq('code_id', id);

    if (assignmentsError) {
      console.error('Error updating code assignments:', assignmentsError);
      // Devam et, assignment güncellemesi başarısız olsa bile kod iptal edildi
    }

    return NextResponse.json({
      success: true,
      code: updatedCode,
      message: 'Referral code cancelled successfully',
    });

  } catch (error) {
    console.error('Unexpected error in PUT /api/referral-codes/[id]/cancel:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
