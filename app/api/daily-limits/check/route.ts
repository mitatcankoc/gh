import { NextRequest, NextResponse } from "next/server";

export async function GET(_request: NextRequest) {
  // Günlük limit tamamen devre dışı.
  // Her zaman kod alınmasına izin veriyoruz.
  return NextResponse.json({
    canClaim: true,
    lastClaimedDate: null,
    limitEnabled: false,
  });
}
