import { NextResponse } from 'next/server';
import {
  beginPrimaryTotpSetup,
  checkLoginRateLimit,
  claimInitialAdminPassword,
  confirmPrimaryTotpSetup,
  createAdminSession,
  disablePrimaryTotp,
  extractBearerToken,
  getAdminAuthStatus,
  getRequestIp,
  getRequestUa,
  getSessionContext,
  hasPermission,
  listActiveSessions,
  recordAdminLoginMeta,
  recordLoginAttempt,
  revokeAdminSession,
  terminateSessionByPrefix,
  updateAdminPassword,
  verifyAdminCredentials,
} from '@/lib/adminAuth';
import { recordAuditLog, recordSystemLog } from '@/lib/enterpriseService';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const status = await getAdminAuthStatus();
    const token = extractBearerToken(request);
    const session = token ? await getSessionContext(token) : null;

    return NextResponse.json({
      ...status,
      authenticated: Boolean(session),
      user: session
        ? {
            id: session.adminUserId,
            username: session.username,
            displayName: session.displayName,
            role: session.role,
            permissions: session.permissions,
            twoFactorEnabled: session.twoFactorEnabled,
          }
        : null,
      sessions: session ? await listActiveSessions(token) : [],
    });
  } catch {
    return NextResponse.json(
      { error: 'بررسی وضعیت احراز هویت ناموفق بود.' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const ip = getRequestIp(request);
  const ua = getRequestUa(request);

  try {
    const body = (await request.json().catch(() => null)) as {
      action?: string;
      username?: string;
      password?: string;
      totpCode?: string;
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

      const token = await createAdminSession({ ipAddress: ip, userAgent: ua });
      const ctx = await getSessionContext(token);

      await recordAuditLog({
        actorName: 'admin',
        actorRole: 'super_admin',
        action: 'AUTH_CLAIM',
        resourceType: 'admin_auth',
        summary: 'تنظیم رمز عبور اولیه مدیر سیستم',
        ipAddress: ip,
      });

      return NextResponse.json(
        {
          ok: true,
          token,
          user: ctx
            ? {
                id: ctx.adminUserId,
                username: ctx.username,
                displayName: ctx.displayName,
                role: ctx.role,
                permissions: ctx.permissions,
                twoFactorEnabled: ctx.twoFactorEnabled,
              }
            : null,
        },
        { status: 201 }
      );
    }

    if (body.action === 'login') {
      const rate = checkLoginRateLimit(ip);
      if (!rate.allowed) {
        return NextResponse.json(
          {
            error: `تعداد تلاش‌های ناموفق بیش از حد مجاز بود. لطفاً ${rate.retryAfterSec} ثانیه دیگر تلاش کنید.`,
            retryAfterSec: rate.retryAfterSec,
          },
          { status: 429 }
        );
      }

      const password = typeof body.password === 'string' ? body.password : '';
      const username = typeof body.username === 'string' ? body.username : 'admin';
      const totpCode = typeof body.totpCode === 'string' ? body.totpCode : undefined;

      const status = await getAdminAuthStatus();
      if (!status.configured) {
        return NextResponse.json(
          { error: 'ابتدا باید رمز عبور اولیه مدیر را تنظیم کنید.' },
          { status: 409 }
        );
      }

      const result = await verifyAdminCredentials(password, username, totpCode);
      if (!result.ok || !result.user) {
        if (!result.requiresTotp) {
          recordLoginAttempt(ip, false);
          await recordSystemLog({
            level: 'warn',
            source: 'auth',
            message: `ورود ناموفق به پنل مدیریت با نام کاربری "${username}"`,
            details: `IP: ${ip}`,
          });
        }
        return NextResponse.json(
          {
            error: result.error || 'کد تایید دوعاملی الزامی است.',
            requiresTotp: Boolean(result.requiresTotp),
          },
          { status: 401 }
        );
      }

      recordLoginAttempt(ip, true);
      await recordAdminLoginMeta(result.user.username, ip);
      const token = await createAdminSession({
        user: result.user,
        ipAddress: ip,
        userAgent: ua,
      });

      await recordAuditLog({
        actorName: result.user.username,
        actorRole: result.user.role,
        action: 'AUTH_LOGIN',
        resourceType: 'admin_sessions',
        summary: `ورود موفق به پنل مدیریت (${result.user.displayName})`,
        ipAddress: ip,
      });

      return NextResponse.json({ ok: true, token, user: result.user }, { status: 200 });
    }

    // Actions below require active session
    const token = extractBearerToken(request);
    const session = await getSessionContext(token);
    if (!session) {
      return NextResponse.json(
        { error: 'نشست کاربری معتبر نیست.' },
        { status: 401 }
      );
    }

    if (body.action === 'change-password') {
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

      await recordAuditLog({
        actorName: session.username,
        actorRole: session.role,
        action: 'PASSWORD_CHANGE',
        resourceType: 'admin_auth',
        summary: 'تغییر رمز عبور پنل مدیریت',
        ipAddress: ip,
      });

      return NextResponse.json({ ok: true }, { status: 200 });
    }

    if (body.action === 'totp-begin') {
      if (!hasPermission(session, 'security')) {
        return NextResponse.json({ error: 'عدم دسترسی امنیتی.' }, { status: 403 });
      }
      const setup = await beginPrimaryTotpSetup(session.username);
      return NextResponse.json({ ok: true, ...setup }, { status: 200 });
    }

    if (body.action === 'totp-confirm') {
      if (!hasPermission(session, 'security')) {
        return NextResponse.json({ error: 'عدم دسترسی امنیتی.' }, { status: 403 });
      }
      const res = await confirmPrimaryTotpSetup(String(body.totpCode || ''));
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 400 });
      }
      await recordAuditLog({
        actorName: session.username,
        actorRole: session.role,
        action: 'TOTP_ENABLED',
        resourceType: 'admin_auth',
        summary: 'فعال‌سازی احراز هویت دوعاملی (2FA)',
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true, twoFactorEnabled: true }, { status: 200 });
    }

    if (body.action === 'totp-disable') {
      if (!hasPermission(session, 'security')) {
        return NextResponse.json({ error: 'عدم دسترسی امنیتی.' }, { status: 403 });
      }
      await disablePrimaryTotp();
      await recordAuditLog({
        actorName: session.username,
        actorRole: session.role,
        action: 'TOTP_DISABLED',
        resourceType: 'admin_auth',
        summary: 'غیرفعال‌سازی احراز هویت دوعاملی (2FA)',
        ipAddress: ip,
      });
      return NextResponse.json({ ok: true, twoFactorEnabled: false }, { status: 200 });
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
  const { searchParams } = new URL(request.url);
  const prefix = searchParams.get('prefix');

  if (prefix) {
    const session = await getSessionContext(token);
    if (!session || !hasPermission(session, 'security')) {
      return NextResponse.json({ error: 'دسترسی غیرمجاز.' }, { status: 403 });
    }
    await terminateSessionByPrefix(prefix);
    await recordAuditLog({
      actorName: session.username,
      actorRole: session.role,
      action: 'SESSION_TERMINATED',
      resourceType: 'admin_sessions',
      resourceId: prefix,
      summary: `قطع دسترسی نشست از راه دور (${prefix}...)`,
      ipAddress: getRequestIp(request),
    });
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  await revokeAdminSession(token);
  return NextResponse.json({ ok: true }, { status: 200 });
}
