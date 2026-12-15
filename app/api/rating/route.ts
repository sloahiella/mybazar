import { NextResponse } from 'next/server';
import { getAdminClient, requireAdmin } from '../_lib/adminAuth';
import { allowed, tooMany } from '../_lib/rateLimit';
import { verifyCustomerToken } from '../_lib/customerToken';

export const runtime = 'nodejs';

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

export async function POST(request: Request) {
  try {
    const admin = getAdminClient();
    const body = await request.json().catch(() => ({}));
    const productId = String(body?.productId || '').trim().slice(0, 40);
    const rating = Math.round(Number(body?.rating));
    if (!/^(moha-)?\d+$/.test(productId) || !(rating >= 1 && rating <= 5)) return fail('সঠিক রেটিং দিন');

    // কে রেটিং দিচ্ছে: অ্যাডমিন (এক ভোট) বা লগইন-করা কাস্টমার (ফোন ধরে এক ভোট)
    let raterKey = '';
    if (await requireAdmin(request, admin)) {
      raterKey = 'admin';
    } else {
      const phone = verifyCustomerToken(String(body?.token || ''));
      if (!phone) return fail('রেটিং দিতে আগে লগইন করুন', 401);
      if (!(await allowed(admin, `rate:${phone}`, 60, 3600))) return tooMany();
      raterKey = 'c:' + phone;
    }

    let exists = false;
    if (productId.startsWith('moha-')) {
      const { data } = await admin.from('mohasagor_assignments').select('mohasagor_product_id').eq('mohasagor_product_id', Number(productId.slice(5))).maybeSingle();
      exists = !!data;
    } else {
      const { data } = await admin.from('products').select('id').eq('id', Number(productId)).maybeSingle();
      exists = !!data;
    }
    if (!exists) return fail('পণ্য পাওয়া যায়নি', 404);

    const { error } = await admin.from('product_ratings').upsert(
      { product_id: productId, rater_key: raterKey, rating, updated_at: new Date().toISOString() },
      { onConflict: 'product_id,rater_key' }
    );
    if (error) {
      console.error('rating error:', error.message);
      return fail('রেটিং দেওয়া যায়নি', 500);
    }

    const { data: st } = await admin.from('product_rating_stats').select('avg_rating, votes').eq('product_id', productId).maybeSingle();
    return NextResponse.json({ ok: true, avg: Number(st?.avg_rating) || rating, votes: st?.votes || 1 });
  } catch (e) {
    console.error('rating route error:', e);
    return fail('কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন', 500);
  }
}