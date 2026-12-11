import crypto from 'crypto';
import {
  getSupabaseAdmin,
  isMissingTableError,
  isSupabaseConfigured,
} from '@/lib/supabaseAdmin';

declare global {
  var __molinoSessionSecret: string | undefined;
  var __molinoClaimedHash: string | undefined;
  var __molinoMemorySessions: Map<string, number> | undefined;
}

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function getSessionSecret(): string {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret) return envSecret;

  if (!globalThis.__molinoSessionSecret) {
    globalThis.__molinoSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__molinoSessionSecret;
}

function getMemorySessions(): Map<string, number> {
  if (!globalThis.__molinoMemorySessions) {
    globalThis.__molinoMemorySessions = new Map<string, number>();
  }
  return globalThis.__molinoMemorySessions;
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

async function getStoredPasswordHash(): Promise<{
  hash: string | null;
  tablesReady: boolean;
}> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('admin_auth')
      .select('password_hash')
      .eq('id', 'primary')
      .maybeSingle();

    if (error) {
      if (isMissingTableError(error)) {
        return {
          hash: globalThis.__molinoClaimedHash || null,
          tablesReady: false,
        };
      }
      throw error;
    }

    if (data?.password_hash) {
      return { hash: String(data.password_hash), tablesReady: true };
    }
    return { hash: null, tablesReady: true };
  }

  return {
    hash: globalThis.__molinoClaimedHash || null,
    tablesReady: false,
  };
}

export async function getAdminAuthStatus(): Promise<{
  configured: boolean;
  envLocked: boolean;
  supabaseConnected: boolean;
  tablesReady: boolean;
}> {
  const envPass = getEnvPasscode();
  const supabaseConnected = isSupabaseConfigured();

  try {
    const { hash, tablesReady } = await getStoredPasswordHash();
    return {
      configured: Boolean(envPass) || Boolean(hash),
      envLocked: Boolean(envPass),
      supabaseConnected,
      tablesReady: supabaseConnected ? tablesReady : false,
    };
  } catch {
    return {
      configured: Boolean(envPass) || Boolean(globalThis.__molinoClaimedHash),
      envLocked: Boolean(envPass),
      supabaseConnected,
      tablesReady: false,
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

  const { hash: existingHash, tablesReady } = await getStoredPasswordHash();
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
    // Atomic insert (primary key 'primary' guarantees one-time bootstrap even under race conditions)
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
    return { ok: true };
  }

  // Fallback when Supabase isn't configured or tables aren't initialized yet
  globalThis.__molinoClaimedHash = newHash;
  return { ok: true };
}

export async function verifyAdminCredentials(password: string): Promise<boolean> {
  const trimmed = password.trim();
  if (!trimmed) return false;

  const envPass = getEnvPasscode();
  if (envPass) {
    return timingSafeCompareStrings(trimmed, envPass);
  }

  const { hash } = await getStoredPasswordHash();
  if (!hash) return false;

  return verifyPasswordScrypt(trimmed, hash);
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

  const valid = await verifyAdminCredentials(currentPassword);
  if (!valid) {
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

export async function createAdminSession(): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const exp = Date.now() + SESSION_TTL_MS;
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${rawToken}.${exp}`)
    .digest('hex');

  const fullToken = `${rawToken}.${exp}.${sig}`;
  const tokenHash = crypto.createHash('sha256').update(fullToken).digest('hex');

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from('admin_sessions').insert({
      token_hash: tokenHash,
      expires_at: new Date(exp).toISOString(),
    });
    if (!error) {
      return fullToken;
    }
    if (!isMissingTableError(error)) {
      throw new Error('Failed to create admin session');
    }
  }

  getMemorySessions().set(tokenHash, exp);
  return fullToken;
}

export async function verifyAdminSessionToken(
  token: string | null | undefined
): Promise<boolean> {
  if (!token || typeof token !== 'string') return false;
  const parts = token.trim().split('.');
  if (parts.length !== 3) return false;

  const [rawToken, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!rawToken || !Number.isFinite(exp) || exp < Date.now()) {
    return false;
  }

  const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

  // 1. Check Supabase admin_sessions when configured (authoritative across Vercel serverless instances)
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from('admin_sessions')
      .select('expires_at')
      .eq('token_hash', tokenHash)
      .maybeSingle();

    if (!error) {
      if (!data?.expires_at) return false;
      return new Date(String(data.expires_at)).getTime() > Date.now();
    }
    if (!isMissingTableError(error)) {
      return false;
    }
  }

  // 2. Fallback verification via HMAC signature + in-memory store (only when Supabase tables are unavailable)
  const memExp = getMemorySessions().get(tokenHash);
  if (!memExp || memExp < Date.now()) {
    return false;
  }

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(`${rawToken}.${expStr}`)
    .digest('hex');

  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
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

export function extractBearerToken(request: Request): string | null {
  const auth = request.headers.get('authorization');
  if (!auth) return null;
  const [scheme, value] = auth.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !value) return null;
  return value.trim();
}
