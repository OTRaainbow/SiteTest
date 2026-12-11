import crypto from 'crypto';
import {
  getSupabaseAdmin,
  isMissingTableError,
  isSupabaseConfigured,
} from '@/lib/supabaseAdmin';
import { SEED_ADMIN_USERS } from '@/data/seedEnterprise';
import { generateOtpAuthUri, generateTotpSecret, verifyTotpCode } from '@/lib/totp';
import type { AdminPermissionKey, AdminRoleKey, AdminSessionView, AdminUserRecord } from '@/types/admin';

export interface StoredAdminUser extends AdminUserRecord {
  passwordHash: string;
  totpSecret?: string;
}

export interface ActiveSessionContext {
  tokenHash: string;
  adminUserId?: number;
  username: string;
  displayName: string;
  role: AdminRoleKey;
  permissions: AdminPermissionKey[];
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  expiresAt: string;
  twoFactorEnabled: boolean;
}

interface LoginAttemptTracker {
  count: number;
  lockedUntil: number;
}

declare global {
  var __molinoSessionSecret: string | undefined;
  var __molinoClaimedHash: string | undefined;
  var __molinoPrimaryTotpSecret: string | undefined;
  var __molinoPrimaryTotpEnabled: boolean | undefined;
  var __molinoMemorySessions: Map<string, ActiveSessionContext> | undefined;
  var __molinoMemoryUsers: StoredAdminUser[] | undefined;
  var __molinoLoginAttempts: Map<string, LoginAttemptTracker> | undefined;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_LOGIN_ATTEMPTS = 6;
const LOCKOUT_MS = 5 * 60 * 1000; // 5 minutes

export const ALL_PERMISSIONS: AdminPermissionKey[] = [
  'dashboard',
  'products',
  'orders',
  'customers',
  'content',
  'media',
  'discounts',
  'seo',
  'reports',
  'settings',
  'support',
  'security',
  'system',
  'backups',
];

function getSessionSecret(): string {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret) return envSecret;

  if (!globalThis.__molinoSessionSecret) {
    globalThis.__molinoSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__molinoSessionSecret;
}

function getMemorySessions(): Map<string, ActiveSessionContext> {
  if (!globalThis.__molinoMemorySessions) {
    globalThis.__molinoMemorySessions = new Map<string, ActiveSessionContext>();
  }
  return globalThis.__molinoMemorySessions;
}

function getAttemptMap(): Map<string, LoginAttemptTracker> {
  if (!globalThis.__molinoLoginAttempts) {
    globalThis.__molinoLoginAttempts = new Map<string, LoginAttemptTracker>();
  }
  return globalThis.__molinoLoginAttempts;
}

export function getRequestIp(request?: Request): string {
  if (!request) return '127.0.0.1';
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return request.headers.get('x-real-ip')?.trim() || '127.0.0.1';
}

export function getRequestUa(request?: Request): string {
  if (!request) return 'Unknown Client';
  return (request.headers.get('user-agent') || 'Browser Client').slice(0, 180);
}

export function checkLoginRateLimit(ip: string): {
  allowed: boolean;
  retryAfterSec?: number;
} {
  const map = getAttemptMap();
  const entry = map.get(ip);
  if (!entry) return { allowed: true };
  if (entry.lockedUntil > Date.now()) {
    return {
      allowed: false,
      retryAfterSec: Math.ceil((entry.lockedUntil - Date.now()) / 1000),
    };
  }
  if (entry.lockedUntil > 0 && entry.lockedUntil <= Date.now()) {
    map.delete(ip);
  }
  return { allowed: true };
}

export function recordLoginAttempt(ip: string, success: boolean): void {
  const map = getAttemptMap();
  if (success) {
    map.delete(ip);
    return;
  }
  const existing = map.get(ip) || { count: 0, lockedUntil: 0 };
  const nextCount = existing.count + 1;
  map.set(ip, {
    count: nextCount,
    lockedUntil: nextCount >= MAX_LOGIN_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0,
  });
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  if (!salt || !hexHash) return false;

  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(hexHash, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

function timingSafeCompareStrings(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

function getEnvPasscode(): string {
  return process.env.ADMIN_PASSCODE?.trim() || '';
}

function getMemoryUsers(): StoredAdminUser[] {
  if (!globalThis.__molinoMemoryUsers) {
    globalThis.__molinoMemoryUsers = SEED_ADMIN_USERS.map((u) => ({
      ...u,
      passwordHash: globalThis.__molinoClaimedHash || '',
    }));
  }
  return globalThis.__molinoMemoryUsers;
}

async function getPrimaryAuthRow(): Promise<{
  hash: string | null;
  totpSecret: string | null;
  totpEnabled: boolean;
  tablesReady: boolean;
}> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('admin_auth')
      .select('password_hash, totp_secret, totp_enabled')
      .eq('id', 'primary')
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        return {
          hash: globalThis.__molinoClaimedHash || null,
          totpSecret: globalThis.__molinoPrimaryTotpSecret || null,
          totpEnabled: Boolean(globalThis.__molinoPrimaryTotpEnabled),
          tablesReady: false,
        };
      }
      throw error;
    }

    if (data?.password_hash) {
      return {
        hash: String(data.password_hash),
        totpSecret: data.totp_secret ? String(data.totp_secret) : null,
        totpEnabled: Boolean(data.totp_enabled),
        tablesReady: true,
      };
    }
    return {
      hash: null,
      totpSecret: null,
      totpEnabled: false,
      tablesReady: true,
    };
  }

  return {
    hash: globalThis.__molinoClaimedHash || null,
    totpSecret: globalThis.__molinoPrimaryTotpSecret || null,
    totpEnabled: Boolean(globalThis.__molinoPrimaryTotpEnabled),
    tablesReady: false,
  };
}

export async function getAdminAuthStatus(): Promise<{
  configured: boolean;
  envLocked: boolean;
  supabaseConnected: boolean;
  tablesReady: boolean;
  twoFactorEnabled: boolean;
}> {
  const envPass = getEnvPasscode();
  const supabaseConnected = isSupabaseConfigured();

  try {
    const { hash, totpEnabled, tablesReady } = await getPrimaryAuthRow();
    return {
      configured: Boolean(envPass) || Boolean(hash),
      envLocked: Boolean(envPass),
      supabaseConnected,
      tablesReady: supabaseConnected ? tablesReady : false,
      twoFactorEnabled: totpEnabled,
    };
  } catch {
    return {
      configured: Boolean(envPass) || Boolean(globalThis.__molinoClaimedHash),
      envLocked: Boolean(envPass),
      supabaseConnected,
      tablesReady: false,
      twoFactorEnabled: Boolean(globalThis.__molinoPrimaryTotpEnabled),
    };
  }
}

export async function claimInitialAdminPassword(
  password: string
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const trimmed = password.trim();
  if (trimmed.length < 6) {
    return {
      ok: false,
      error: 'رمز عبور باید حداقل ۶ کاراکتر باشد.',
      status: 400,
    };
  }

  if (getEnvPasscode()) {
    return {
      ok: false,
      error: 'رمز مدیر از طریق متغیر محیطی تنظیم شده و قابل ثبت مجدد نیست.',
      status: 409,
    };
  }

  const { hash: existingHash, tablesReady } = await getPrimaryAuthRow();
  if (existingHash) {
    return {
      ok: false,
      error: 'رمز مدیر قبلاً تنظیم شده است. لطفاً وارد شوید.',
      status: 409,
    };
  }

  const newHash = hashPasswordScrypt(trimmed);
  const supabase = getSupabaseAdmin();

  if (supabase && tablesReady) {
    const { error } = await supabase.from('admin_auth').insert({
      id: 'primary',
      password_hash: newHash,
    });

    if (error) {
      if (error.code === '23505') {
        return {
          ok: false,
          error: 'رمز مدیر قبلاً ثبت شده است.',
          status: 409,
        };
      }
      return {
        ok: false,
        error: 'ذخیره رمز مدیر در پایگاه داده ناموفق بود.',
        status: 500,
      };
    }

    // Also ensure primary super_admin exists in admin_users
    await supabase.from('admin_users').upsert(
      {
        username: 'admin',
        display_name: 'مدیر کل سیستم (Super Admin)',
        email: 'admin@molino-paint.ir',
        role: 'super_admin',
        permissions: ALL_PERMISSIONS,
        password_hash: newHash,
        is_active: true,
      },
      { onConflict: 'username' }
    );
    return { ok: true };
  }

  globalThis.__molinoClaimedHash = newHash;
  const users = getMemoryUsers();
  const primary = users.find((u) => u.username === 'admin');
  if (primary) primary.passwordHash = newHash;
  return { ok: true };
}

export async function verifyAdminCredentials(
  password: string,
  username?: string,
  totpCode?: string
): Promise<{
  ok: boolean;
  requiresTotp?: boolean;
  error?: string;
  user?: {
    id?: number;
    username: string;
    displayName: string;
    role: AdminRoleKey;
    permissions: AdminPermissionKey[];
    twoFactorEnabled: boolean;
  };
}> {
  const trimmed = password.trim();
  const uname = (username || 'admin').trim().toLowerCase();
  if (!trimmed) return { ok: false, error: 'رمز عبور وارد نشده است.' };

  const envPass = getEnvPasscode();

  // Check named non-primary admin user if username !== 'admin'
  if (uname !== 'admin') {
    const users = await listStoredAdminUsers();
    const match = users.find((u) => u.username.toLowerCase() === uname);
    if (!match || !match.isActive || !match.passwordHash) {
      return { ok: false, error: 'نام کاربری یا رمز عبور نادرست است.' };
    }
    if (!verifyPasswordScrypt(trimmed, match.passwordHash)) {
      return { ok: false, error: 'نام کاربری یا رمز عبور نادرست است.' };
    }
    if (match.twoFactorEnabled && match.totpSecret) {
      if (!totpCode) {
        return { ok: false, requiresTotp: true };
      }
      if (!verifyTotpCode(match.totpSecret, totpCode)) {
        return { ok: false, requiresTotp: true, error: 'کد تایید دوعاملی (2FA) نادرست است.' };
      }
    }
    return {
      ok: true,
      user: {
        id: match.id,
        username: match.username,
        displayName: match.displayName,
        role: match.role,
        permissions: match.permissions,
        twoFactorEnabled: match.twoFactorEnabled,
      },
    };
  }

  // Primary 'admin' authentication
  const primaryRow = await getPrimaryAuthRow();
  let passwordValid = false;
  if (envPass) {
    passwordValid = timingSafeCompareStrings(trimmed, envPass);
  } else if (primaryRow.hash) {
    passwordValid = verifyPasswordScrypt(trimmed, primaryRow.hash);
  }

  if (!passwordValid) {
    return { ok: false, error: 'رمز عبور واردشده صحیح نیست.' };
  }

  if (primaryRow.totpEnabled && primaryRow.totpSecret) {
    if (!totpCode) {
      return { ok: false, requiresTotp: true };
    }
    if (!verifyTotpCode(primaryRow.totpSecret, totpCode)) {
      return { ok: false, requiresTotp: true, error: 'کد تایید دوعاملی (2FA) نادرست است.' };
    }
  }

  return {
    ok: true,
    user: {
      id: 1,
      username: 'admin',
      displayName: 'مدیر کل سیستم (Super Admin)',
      role: 'super_admin',
      permissions: ALL_PERMISSIONS,
      twoFactorEnabled: primaryRow.totpEnabled,
    },
  };
}

export async function recordAdminLoginMeta(username: string, ip: string): Promise<void> {
  const now = new Date().toISOString();
  const users = getMemoryUsers();
  const memMatch = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
  if (memMatch) {
    memMatch.lastLoginAt = now;
    memMatch.lastIp = ip;
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      await supabase
        .from('admin_users')
        .update({ last_login_at: now, last_ip: ip })
        .eq('username', username);
    } catch {
      // ignore if table not ready yet
    }
  }
}

export async function updateAdminPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  if (getEnvPasscode()) {
    return {
      ok: false,
      error: 'رمز عبور از طریق متغیر محیطی ADMIN_PASSCODE مدیریت می‌شود.',
      status: 400,
    };
  }

  const check = await verifyAdminCredentials(currentPassword);
  if (!check.ok && !check.requiresTotp) {
    return {
      ok: false,
      error: 'رمز عبور فعلی نادرست است.',
      status: 401,
    };
  }

  const trimmedNew = newPassword.trim();
  if (trimmedNew.length < 6) {
    return {
      ok: false,
      error: 'رمز عبور جدید باید حداقل ۶ کاراکتر باشد.',
      status: 400,
    };
  }

  const newHash = hashPasswordScrypt(trimmedNew);
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { error } = await supabase.from('admin_auth').upsert({
      id: 'primary',
      password_hash: newHash,
      updated_at: new Date().toISOString(),
    });
    if (!error) {
      return { ok: true };
    }
    if (!isMissingTableError(error)) {
      return { ok: false, error: 'خطا در به‌روزرسانی رمز عبور.', status: 500 };
    }
  }

  globalThis.__molinoClaimedHash = newHash;
  return { ok: true };
}

export async function createAdminSession(params?: {
  user?: {
    id?: number;
    username: string;
    displayName: string;
    role: AdminRoleKey;
    permissions: AdminPermissionKey[];
    twoFactorEnabled: boolean;
  };
  ipAddress?: string;
  userAgent?: string;
}): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const exp = Date.now() + SESSION_TTL_MS;
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${rawToken}.${exp}`)
    .digest('hex');

  const fullToken = `${rawToken}.${exp}.${sig}`;
  const tokenHash = crypto.createHash('sha256').update(fullToken).digest('hex');

  const u = params?.user || {
    id: 1,
    username: 'admin',
    displayName: 'مدیر کل سیستم',
    role: 'super_admin' as AdminRoleKey,
    permissions: ALL_PERMISSIONS,
    twoFactorEnabled: Boolean(globalThis.__molinoPrimaryTotpEnabled),
  };

  const sessionCtx: ActiveSessionContext = {
    tokenHash,
    adminUserId: u.id,
    username: u.username,
    displayName: u.displayName,
    role: u.role,
    permissions: u.permissions,
    ipAddress: params?.ipAddress || '127.0.0.1',
    userAgent: params?.userAgent || 'Browser Client',
    createdAt: new Date().toISOString(),
    expiresAt: new Date(exp).toISOString(),
    twoFactorEnabled: u.twoFactorEnabled,
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from('admin_sessions').insert({
      token_hash: tokenHash,
      admin_user_id: u.id ?? null,
      username: u.username,
      role: u.role,
      ip_address: sessionCtx.ipAddress,
      user_agent: sessionCtx.userAgent,
      expires_at: sessionCtx.expiresAt,
    });
    if (!error) {
      getMemorySessions().set(tokenHash, sessionCtx);
      return fullToken;
    }
    if (!isMissingTableError(error)) {
      throw new Error('Failed to create admin session');
    }
  }

  getMemorySessions().set(tokenHash, sessionCtx);
  return fullToken;
}

export async function getSessionContext(
  token: string | null | undefined
): Promise<ActiveSessionContext | null> {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return null;

  const [rawToken, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!rawToken || !Number.isFinite(exp) || exp < Date.now()) {
    return null;
  }

  const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data, error } = await supabase
      .from('admin_sessions')
      .select('token_hash, admin_user_id, username, role, ip_address, user_agent, created_at, expires_at')
      .eq('token_hash', tokenHash)
      .maybeSingle();

    if (!error) {
      if (!data?.expires_at) return null;
      if (new Date(String(data.expires_at)).getTime() <= Date.now()) return null;

      const uname = String(data.username || 'admin');
      const role = (data.role as AdminRoleKey) || 'super_admin';
      let permissions: AdminPermissionKey[] = ALL_PERMISSIONS;
      let displayName = 'مدیر کل سیستم';
      let twoFactorEnabled = false;

      if (uname !== 'admin') {
        const users = await listStoredAdminUsers();
        const found = users.find((u) => u.username === uname);
        if (!found || !found.isActive) return null;
        permissions = found.permissions;
        displayName = found.displayName;
        twoFactorEnabled = found.twoFactorEnabled;
      } else {
        const primary = await getPrimaryAuthRow();
        twoFactorEnabled = primary.totpEnabled;
      }

      return {
        tokenHash,
        adminUserId: data.admin_user_id ? Number(data.admin_user_id) : 1,
        username: uname,
        displayName,
        role,
        permissions,
        ipAddress: String(data.ip_address || '127.0.0.1'),
        userAgent: String(data.user_agent || 'Browser Client'),
        createdAt: String(data.created_at || new Date().toISOString()),
        expiresAt: String(data.expires_at),
        twoFactorEnabled,
      };
    }
    if (!isMissingTableError(error)) {
      return null;
    }
  }

  const mem = getMemorySessions().get(tokenHash);
  if (!mem || new Date(mem.expiresAt).getTime() < Date.now()) {
    return null;
  }

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${rawToken}.${expStr}`)
    .digest('hex');

  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  return mem;
}

export async function verifyAdminSessionToken(
  token: string | null | undefined
): Promise<boolean> {
  const ctx = await getSessionContext(token);
  return Boolean(ctx);
}

export function hasPermission(
  ctx: ActiveSessionContext | null,
  permission: AdminPermissionKey
): boolean {
  if (!ctx) return false;
  if (ctx.role === 'super_admin') return true;
  return ctx.permissions.includes(permission);
}

export async function revokeAdminSession(
  token: string | null | undefined
): Promise<void> {
  if (!token) return;
  const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');
  getMemorySessions().delete(tokenHash);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      await supabase.from('admin_sessions').delete().eq('token_hash', tokenHash);
    } catch {
      // ignore cleanup failure
    }
  }
}

export async function listActiveSessions(
  currentToken: string | null | undefined
): Promise<AdminSessionView[]> {
  const currentHash = currentToken
    ? crypto.createHash('sha256').update(currentToken.trim()).digest('hex')
    : '';
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data, error } = await supabase
      .from('admin_sessions')
      .select('token_hash, admin_user_id, username, role, ip_address, user_agent, created_at, expires_at')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      return data.map((row) => ({
        tokenHashPrefix: String(row.token_hash).slice(0, 12),
        adminUserId: row.admin_user_id ? Number(row.admin_user_id) : undefined,
        username: String(row.username || 'admin'),
        role: (row.role as AdminRoleKey) || 'super_admin',
        ipAddress: String(row.ip_address || 'unknown'),
        userAgent: String(row.user_agent || 'Browser'),
        createdAt: String(row.created_at),
        expiresAt: String(row.expires_at),
        isCurrent: String(row.token_hash) === currentHash,
      }));
    }
  }

  const now = Date.now();
  return Array.from(getMemorySessions().values())
    .filter((s) => new Date(s.expiresAt).getTime() > now)
    .map((s) => ({
      tokenHashPrefix: s.tokenHash.slice(0, 12),
      adminUserId: s.adminUserId,
      username: s.username,
      role: s.role,
      ipAddress: s.ipAddress,
      userAgent: s.userAgent,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      isCurrent: s.tokenHash === currentHash,
    }));
}

export async function terminateSessionByPrefix(prefix: string): Promise<void> {
  if (!prefix || prefix.length < 8) return;
  for (const [key] of getMemorySessions()) {
    if (key.startsWith(prefix)) {
      getMemorySessions().delete(key);
    }
  }
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from('admin_sessions').delete().like('token_hash', `${prefix}%`);
  }
}

export async function beginPrimaryTotpSetup(accountName = 'admin'): Promise<{
  secret: string;
  otpAuthUri: string;
}> {
  const secret = generateTotpSecret();
  globalThis.__molinoPrimaryTotpSecret = secret;
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('admin_auth')
      .update({ totp_secret: secret, updated_at: new Date().toISOString() })
      .eq('id', 'primary');
  }
  return {
    secret,
    otpAuthUri: generateOtpAuthUri({
      secret,
      accountName,
      issuer: 'Molino Paint Admin',
    }),
  };
}

export async function confirmPrimaryTotpSetup(
  code: string
): Promise<{ ok: boolean; error?: string }> {
  const row = await getPrimaryAuthRow();
  const secret = row.totpSecret || globalThis.__molinoPrimaryTotpSecret;
  if (!secret) {
    return { ok: false, error: 'ابتدا کلید راه‌اندازی 2FA را ایجاد کنید.' };
  }
  if (!verifyTotpCode(secret, code)) {
    return { ok: false, error: 'کد ۶ رقمی واردشده معتبر نیست.' };
  }
  globalThis.__molinoPrimaryTotpSecret = secret;
  globalThis.__molinoPrimaryTotpEnabled = true;
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('admin_auth')
      .update({
        totp_secret: secret,
        totp_enabled: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', 'primary');
  }
  return { ok: true };
}

export async function disablePrimaryTotp(): Promise<void> {
  globalThis.__molinoPrimaryTotpEnabled = false;
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from('admin_auth')
      .update({ totp_enabled: false, updated_at: new Date().toISOString() })
      .eq('id', 'primary');
  }
}

async function listStoredAdminUsers(): Promise<StoredAdminUser[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('admin_users')
      .select('*')
      .order('id', { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data.map((r) => ({
        id: Number(r.id),
        username: String(r.username),
        displayName: String(r.display_name),
        email: String(r.email),
        role: (r.role as AdminRoleKey) || 'store_manager',
        permissions: Array.isArray(r.permissions)
          ? (r.permissions as AdminPermissionKey[])
          : [],
        passwordHash: String(r.password_hash || ''),
        totpSecret: r.totp_secret ? String(r.totp_secret) : undefined,
        twoFactorEnabled: Boolean(r.totp_enabled),
        isActive: r.is_active !== false,
        lastLoginAt: r.last_login_at ? String(r.last_login_at) : undefined,
        lastIp: r.last_ip ? String(r.last_ip) : undefined,
        createdAt: String(r.created_at || new Date().toISOString()),
      }));
    }
  }
  return getMemoryUsers();
}

export async function listPublicAdminUsers(): Promise<AdminUserRecord[]> {
  const users = await listStoredAdminUsers();
  return users.map((u) => ({
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    email: u.email,
    role: u.role,
    permissions: u.permissions,
    isActive: u.isActive,
    twoFactorEnabled: u.twoFactorEnabled,
    lastLoginAt: u.lastLoginAt,
    lastIp: u.lastIp,
    createdAt: u.createdAt,
  }));
}

export async function saveAdminUser(input: {
  id?: number;
  username: string;
  displayName: string;
  email: string;
  role: AdminRoleKey;
  permissions: AdminPermissionKey[];
  password?: string;
  isActive: boolean;
}): Promise<{ ok: boolean; user?: AdminUserRecord; error?: string }> {
  const username = input.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
  if (!username || username.length < 3) {
    return { ok: false, error: 'نام کاربری باید حداقل ۳ کاراکتر انگلیسی باشد.' };
  }
  const passwordHash =
    input.password && input.password.trim().length >= 6
      ? hashPasswordScrypt(input.password.trim())
      : undefined;

  if (!input.id && !passwordHash) {
    return { ok: false, error: 'برای مدیر جدید رمز عبور حداقل ۶ کاراکتری الزامی است.' };
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const payload: Record<string, unknown> = {
      username,
      display_name: input.displayName.trim() || username,
      email: input.email.trim() || `${username}@molino-paint.ir`,
      role: input.role,
      permissions: input.permissions,
      is_active: input.isActive,
    };
    if (passwordHash) payload.password_hash = passwordHash;

    if (input.id) {
      const { data, error } = await supabase
        .from('admin_users')
        .update(payload)
        .eq('id', input.id)
        .select('*')
        .maybeSingle();
      if (!error && data) {
        return {
          ok: true,
          user: {
            id: Number(data.id),
            username: String(data.username),
            displayName: String(data.display_name),
            email: String(data.email),
            role: data.role as AdminRoleKey,
            permissions: (data.permissions as AdminPermissionKey[]) || [],
            isActive: data.is_active !== false,
            twoFactorEnabled: Boolean(data.totp_enabled),
            createdAt: String(data.created_at),
          },
        };
      }
    } else {
      const { data, error } = await supabase
        .from('admin_users')
        .insert(payload)
        .select('*')
        .single();
      if (!error && data) {
        return {
          ok: true,
          user: {
            id: Number(data.id),
            username: String(data.username),
            displayName: String(data.display_name),
            email: String(data.email),
            role: data.role as AdminRoleKey,
            permissions: (data.permissions as AdminPermissionKey[]) || [],
            isActive: data.is_active !== false,
            twoFactorEnabled: Boolean(data.totp_enabled),
            createdAt: String(data.created_at),
          },
        };
      }
      if (error && !isMissingTableError(error)) {
        return { ok: false, error: 'ذخیره کاربر مدیر در Supabase ناموفق بود (نام کاربری تکراری است).' };
      }
    }
  }

  const users = getMemoryUsers();
  if (input.id) {
    const idx = users.findIndex((u) => u.id === input.id);
    if (idx >= 0) {
      users[idx] = {
        ...users[idx],
        username,
        displayName: input.displayName.trim() || username,
        email: input.email.trim(),
        role: input.role,
        permissions: input.permissions,
        isActive: input.isActive,
        passwordHash: passwordHash || users[idx].passwordHash,
      };
      const u = users[idx];
      return {
        ok: true,
        user: {
          id: u.id,
          username: u.username,
          displayName: u.displayName,
          email: u.email,
          role: u.role,
          permissions: u.permissions,
          isActive: u.isActive,
          twoFactorEnabled: u.twoFactorEnabled,
          createdAt: u.createdAt,
        },
      };
    }
  }
  const nextId = users.reduce((m, u) => Math.max(m, u.id), 0) + 1;
  const created: StoredAdminUser = {
    id: nextId,
    username,
    displayName: input.displayName.trim() || username,
    email: input.email.trim(),
    role: input.role,
    permissions: input.permissions,
    isActive: input.isActive,
    twoFactorEnabled: false,
    passwordHash: passwordHash || '',
    createdAt: new Date().toISOString(),
  };
  users.push(created);
  return {
    ok: true,
    user: {
      id: created.id,
      username: created.username,
      displayName: created.displayName,
      email: created.email,
      role: created.role,
      permissions: created.permissions,
      isActive: created.isActive,
      twoFactorEnabled: created.twoFactorEnabled,
      createdAt: created.createdAt,
    },
  };
}

export async function deleteAdminUser(id: number): Promise<void> {
  if (id === 1) return;
  const users = getMemoryUsers();
  globalThis.__molinoMemoryUsers = users.filter((u) => u.id !== id);
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from('admin_users').delete().eq('id', id);
  }
}

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get('authorization');
  if (!auth) return null;
  const [scheme, value] = auth.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !value) return null;
  return value.trim();
}
