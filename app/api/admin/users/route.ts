import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/adminGuard';
import {
  deleteAdminUser,
  listPublicAdminUsers,
  saveAdminUser,
} from '@/lib/adminAuth';
import { recordAuditLog } from '@/lib/enterpriseService';
import type { AdminPermissionKey, AdminRoleKey } from '@/types/admin';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminSession(request, 'security');
  if (!auth.ok) return auth.response;

  const users = await listPublicAdminUsers();
  return NextResponse.json({ users }, { status: 200 });
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'security');
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => null)) as {
      id?: number;
      username?: string;
      displayName?: string;
      email?: string;
      role?: AdminRoleKey;
      permissions?: AdminPermissionKey[];
      password?: string;
      isActive?: boolean;
    } | null;

    if (!body || !body.username) {
      return NextResponse.json(
        { error: 'نام کاربری مدیر الزامی است.' },
        { status: 400 }
      );
    }

    const res = await saveAdminUser({
      id: body.id ? Number(body.id) : undefined,
      username: body.username,
      displayName: body.displayName || body.username,
      email: body.email || '',
      role: body.role || 'store_manager',
      permissions: Array.isArray(body.permissions) ? body.permissions : ['dashboard'],
      password: body.password,
      isActive: body.isActive !== false,
    });

    if (!res.ok || !res.user) {
      return NextResponse.json(
        { error: res.error || 'خطا در ذخیره حساب مدیر.' },
        { status: 400 }
      );
    }

    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: body.id ? 'UPDATE_ADMIN_USER' : 'CREATE_ADMIN_USER',
      resourceType: 'admin_users',
      resourceId: res.user.username,
      summary: `${body.id ? 'ویرایش' : 'ایجاد'} مدیر: ${res.user.displayName} (${res.user.role})`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true, user: res.user }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'ذخیره مدیر با خطای داخلی مواجه شد.' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdminSession(request, 'security');
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isFinite(id) || id <= 1) {
      return NextResponse.json(
        { error: 'مدیر اصلی سیستم (ID 1) قابل حذف نیست.' },
        { status: 400 }
      );
    }

    await deleteAdminUser(id);
    await recordAuditLog({
      actorName: auth.session.username,
      actorRole: auth.session.role,
      action: 'DELETE_ADMIN_USER',
      resourceType: 'admin_users',
      resourceId: String(id),
      summary: `حذف مدیر با شناسه #${id}`,
      ipAddress: auth.ip,
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'حذف مدیر ناموفق بود.' },
      { status: 500 }
    );
  }
}
