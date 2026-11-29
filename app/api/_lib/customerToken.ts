import crypto from 'crypto';

const MAX_AGE_MS = 180 * 24 * 3600 * 1000; // ১৮০ দিন, তারপর আবার ওটিপি

function secret() {
  return process.env.OTP_SECRET || '';
}

export function signCustomerToken(phone: string) {
  if (!secret()) throw new Error('OTP_SECRET missing');
  const payload = Buffer.from(JSON.stringify({ p: phone, t: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

// ঠিক হলে ফোন নম্বর ফেরত দেয়, নইলে null
export function verifyCustomerToken(token: string): string | null {
  try {
    if (!secret()) return null;
    const [payload, sig] = String(token || '').split('.');
    if (!payload || !sig) return null;
    const expected = crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.p !== 'string' || !data.t || Date.now() - data.t > MAX_AGE_MS) return null;
    return data.p;
  } catch {
    return null;
  }
}