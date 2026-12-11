import { NextResponse } from 'next/server';
import {
  claimInitialAdminPassword,
  createAdminSession,
  extractBearerToken,
  getAdminAuthStatus,
  revokeAdminSession,
  updateAdminPassword,
  verifyAdminCredentials,
  verifyAdminSessionToken,
} from '@/lib/adminAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const status = await getAdminAuthStatus();
    const token = extractBearerToken(request);
    const authenticated = token ? await verifyAdminSessionToken(token) : false;

    return NextResponse.json({
      ...status,
      authenticated,
    });
  } catch {
    return NextResponse.json(
      { error: 'بررسی وضعیت احراز هویت ناموفق بود.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      action?: string;
      password?: string;
      currentPassword?: string;
      newPassword?: string;
    } | null;

    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: 'بدنه درخواست نامعتبر است.' },
        { status: 400 }
      );
    }

    if (body.action === 'claim') {
      const password = typeof body.password === 'string' ? body.password : '';
      const result = await claimInitialAdminPassword(password);
      if (!result.ok) {
        return NextResponse.json(
          { error: result.error },
          { status: result.status }
        );
      }

      const token = await createAdminSession();
      return NextResponse.json({ ok: true, token }, { status: 201 });
    }

    if (body.action === 'login') {
      const password = typeof body.password === 'string' ? body.password : '';
      const status = await getAdminAuthStatus();
      if (!status.configured) {
        return NextResponse.json(
          { error: 'ابتدا باید رمز عبور اولیه مدیر را تنظیم کنید.' },
          { status: 409 }
        );
      }

      const valid = await verifyAdminCredentials(password);
      if (!valid) {
        return NextResponse.json(
          { error: 'رمز عبور واردشده صحیح نیست.' },
          { status: 401 }
        );
      }

      const token = await createAdminSession();
      return NextResponse.json({ ok: true, token }, { status: 200 });
    }

    if (body.action === 'change-password') {
      const token = extractBearerToken(request);
      if (!(await verifyAdminSessionToken(token))) {
        return NextResponse.json(
          { error: 'نشست کاربری معتبر نیست.' },
          { status: 401 }
        );
      }

      const currentPassword =
        typeof body.currentPassword === 'string' ? body.currentPassword : '';
      const newPassword =
        typeof body.newPassword === 'string' ? body.newPassword : '';

      const updated = await updateAdminPassword(currentPassword, newPassword);
      if (!updated.ok) {
        return NextResponse.json(
          { error: updated.error },
          { status: updated.status }
        );
      }
      return NextResponse.json({ ok: true }, { status: 200 });
    }

    return NextResponse.json({ error: 'عملیات نامعتبر است.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: 'خطای داخلی در احراز هویت مدیر.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const token = extractBearerToken(request);
  await revokeAdminSession(token);
  return NextResponse.json({ ok: true }, { status: 200 });
}
