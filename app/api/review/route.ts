import { NextResponse } from 'next/server';
import { getAdminClient } from '../_lib/adminAuth';
import { allowed, tooMany } from '../_lib/rateLimit';
import { verifyCustomerToken } from '../_lib/customerToken';

export const runtime = 'nodejs';

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });
const NOT_BOUGHT = 'শুধু যিনি এই পণ্য কিনে ডেলিভারি পেয়েছেন, তিনিই রিভিউ দিতে পারবেন।';

export async function POST(request: Request) {
  try {
    const admin = getAdminClient();
    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || '');
    const productId = String(body?.productId || '').trim().slice(0, 40);
    if (!/^(moha-)?\d+$/.test(productId)) return fail('পণ্য চেনা যায়নি');

    const phone = verifyCustomerToken(String(body?.token || ''));
    if (!phone) return fail('রিভিউ দিতে আগে লগইন করুন', 401);

    // নিজের রিভিউ (অনুমোদিত হোক বা না হোক) আর রিভিউ দেওয়ার অনুমতি
    if (action === 'mine') {
      if (!(await allowed(admin, `review-mine:${phone}`, 600, 3600))) return tooMany();
      const { data } = await admin.from('reviews').select('id, review, is_approved, created_at')
        .eq('product_id', productId).eq('customer_phone', phone).maybeSingle();
      const { data: bought } = await admin.rpc('customer_bought_product', { p_phone: phone, p_pid: productId });
      return NextResponse.json({ ok: true, review: data || null, canReview: bought === true });
    }

    if (action === 'add') {
      const text = String(body?.text || '').trim().slice(0, 1000);
      if (text.length < 2) return fail('রিভিউ লিখুন');
      if (!(await allowed(admin, `review:${phone}`, 20, 3600))) return tooMany();

      let exists = false;
      if (productId.startsWith('moha-')) {
        const { data } = await admin.from('mohasagor_assignments').select('mohasagor_product_id').eq('mohasagor_product_id', Number(productId.slice(5))).maybeSingle();
        exists = !!data;
      } else {
        const { data } = await admin.from('products').select('id').eq('id', Number(productId)).maybeSingle();
        exists = !!data;
      }
      if (!exists) return fail('পণ্য পাওয়া যায়নি', 404);

      const { data: bought, error: bErr } = await admin.rpc('customer_bought_product', { p_phone: phone, p_pid: productId });
      if (bErr) {
        console.error('bought check error:', bErr.message);
        return fail('এখন যাচাই করা যাচ্ছে না, একটু পরে চেষ্টা করুন', 500);
      }
      if (bought !== true) return fail(NOT_BOUGHT, 403);

      const { data: dup } = await admin.from('reviews').select('id').eq('product_id', productId).eq('customer_phone', phone).maybeSingle();
      if (dup) return fail('আপনি এই পণ্যে আগেই রিভিউ দিয়েছেন', 409);

      // নাম অ্যাকাউন্ট থেকে, ব্রাউজার থেকে নয়
      const { data: c } = await admin.from('customers').select('name').eq('phone', phone).maybeSingle();
      const { error } = await admin.from('reviews').insert({
        product_id: productId, customer_phone: phone, customer_name: c?.name || 'কাস্টমার',
        review: text, is_approved: false,
      });
      if (error) {
        if (String((error as any).code) === '23505') return fail('আপনি এই পণ্যে আগেই রিভিউ দিয়েছেন', 409);
        console.error('review add error:', error.message);
        return fail('রিভিউ পাঠানো যায়নি', 500);
      }
      return NextResponse.json({ ok: true });
    }

    return fail('অজানা কাজ');
  } catch (e) {
    console.error('review route error:', e);
    return fail('কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন', 500);
  }
}