import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Kimlik doğrulama kontrolü
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Kullanıcı rolünü al (isteğe bağlı - admin daha detaylı istatistik görebilir)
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

    // 1. Referral codes by status
    const { data: codesByStatus, error: codesError } = await supabase
      .from('referral_codes')
      .select('status');

    if (codesError) {
      console.error('Error fetching codes by status:', codesError);
    }

    const statusCounts = {
      active: 0,
      used: 0,
      cancelled: 0,
    };

    codesByStatus?.forEach((code: any) => {
      if (code.status in statusCounts) {
        statusCounts[code.status as keyof typeof statusCounts]++;
      }
    });

    // 2. Daily claims for last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split('T')[0];

    const { data: dailyClaims, error: claimsError } = await supabase
      .from('daily_code_limit')
      .select('claimed_date')
      .gte('claimed_date', thirtyDaysAgoStr);

    if (claimsError) {
      console.error('Error fetching daily claims:', claimsError);
    }

    // Group by date
    const claimsByDate: Record<string, number> = {};
    dailyClaims?.forEach((claim: any) => {
      const date = claim.claimed_date;
      claimsByDate[date] = (claimsByDate[date] || 0) + 1;
    });

    // Convert to array format
    const dailyClaimsArray = Object.entries(claimsByDate)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // 3. Most popular games (from referral codes)
    const { data: games, error: gamesError } = await supabase
      .from('referral_codes')
      .select('game, current_uses');

    if (gamesError) {
      console.error('Error fetching games:', gamesError);
    }

    const gameStats: Record<string, { totalCodes: number; totalUses: number }> = {};
    games?.forEach((code: any) => {
      if (!gameStats[code.game]) {
        gameStats[code.game] = { totalCodes: 0, totalUses: 0 };
      }
      gameStats[code.game].totalCodes++;
      gameStats[code.game].totalUses += code.current_uses;
    });

    const popularGames = Object.entries(gameStats)
      .map(([game, stats]) => ({
        game,
        totalCodes: stats.totalCodes,
        totalUses: stats.totalUses,
      }))
      .sort((a, b) => b.totalUses - a.totalUses);

    // 4. Additional stats for admin
    let additionalStats = {};
    if (isAdmin) {
      // Total accounts
      const { count: totalAccounts } = await supabase
        .from('gpt_accounts')
        .select('*', { count: 'exact', head: true });

      // Active accounts
      const { count: activeAccounts } = await supabase
        .from('gpt_accounts')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active');

      // Total users
      const { count: totalUsers } = await supabase
        .from('users')
        .select('*', { count: 'exact', head: true });

      // Total assignments
      const { count: totalAssignments } = await supabase
        .from('code_assignments')
        .select('*', { count: 'exact', head: true });

      additionalStats = {
        totalAccounts: totalAccounts || 0,
        activeAccounts: activeAccounts || 0,
        totalUsers: totalUsers || 0,
        totalAssignments: totalAssignments || 0,
      };
    }

    return NextResponse.json({
      codesByStatus: statusCounts,
      dailyClaims: dailyClaimsArray,
      popularGames,
      totalCodes: (codesByStatus?.length || 0),
      totalClaims: (dailyClaims?.length || 0),
      ...additionalStats,
    });

  } catch (error) {
    console.error('Unexpected error in GET /api/statistics:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
