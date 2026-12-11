import { NextResponse } from 'next/server';
import {
  extractBearerToken,
  getRequestIp,
  getRequestUa,
  getSessionContext,
  hasPermission,
  type ActiveSessionContext,
} from '@/lib/adminAuth';
import type { AdminPermissionKey } from '@/types/admin';

export async function requireAdminSession(
  request: Request,
  permission?: AdminPermissionKey | AdminPermissionKey[]
): Promise<
  | {
      ok: true;
      session: ActiveSessionContext;
      token: string;
      ip: string;
      ua: string;
    }
  | { ok: false; response: NextResponse }
> {
  const token = extractBearerToken(request);
  const ip = getRequestIp(request);
  const ua = getRequestUa(request);
  const session = await getSessionContext(token);

  if (!session || !token) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'دسترسی غیرمجاز یا نشست منقضی شده است. لطفاً مجدداً وارد شوید.' },
        { status: 401 }
      ),
    };
  }

  if (permission) {
    const required = Array.isArray(permission) ? permission : [permission];
    const allowed = required.some((perm) => hasPermission(session, perm));
    if (!allowed) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: 'نقش کاربری شما مجوز دسترسی به این بخش را ندارد.' },
          { status: 403 }
        ),
      };
    }
  }

  return { ok: true, session, token, ip, ua };
}
