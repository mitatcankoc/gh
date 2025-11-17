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

    // Request body'den hangi flag'in güncelleneceğini al
    const body = await request.json();
    const { action } = body; // 'qr_code_used' veya 'secret_key_revealed'

    if (!action || !['qr_code_used', 'secret_key_revealed'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be "qr_code_used" or "secret_key_revealed"' },
        { status: 400 }
      );
    }

    // Güncellenecek veriyi hazırla
    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    if (action === 'qr_code_used') {
      updateData.qr_code_used = true;
    } else if (action === 'secret_key_revealed') {
      updateData.secret_key_revealed = true;
      updateData.secret_key_revealed_at = new Date().toISOString();
    }

    // Assignment kaydını güncelle
    const { data: updatedAssignment, error: updateError } = await (supabase as any)
      .from('code_assignments')
      .update(updateData)
      .eq('assignment_id', id)
      .select('assignment_id, qr_code_used, secret_key_revealed, secret_key_revealed_at')
      .single();

    if (updateError) {
      if (updateError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Assignment not found' },
          { status: 404 }
        );
      }
      console.error('Error updating assignment:', updateError);
      return NextResponse.json(
        { error: 'Failed to update assignment' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      assignment: updatedAssignment,
      message: `Successfully marked as ${action === 'qr_code_used' ? 'QR code used' : 'secret key revealed'}`,
    });

  } catch (error) {
    console.error('Unexpected error in PUT /api/assignments/[id]/confirm:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
