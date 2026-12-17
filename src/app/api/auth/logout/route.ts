import { NextResponse } from 'next/server';
import { revokeCurrentSession } from '@/lib/auth';

export async function POST() {
  try {
    await revokeCurrentSession();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('POST /api/auth/logout error:', err);
    return NextResponse.json({ error: '登出失敗' }, { status: 500 });
  }
}
