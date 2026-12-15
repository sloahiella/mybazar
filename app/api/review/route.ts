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
    const action = String(body?.action || '');

    if (action === 'add') {
      const productId = String(body?.productId || '').trim().slice(0, 40);
      const text = String(body?.text || '').trim().slice(0, 1000);
      if (!/^(moha-)?\d+$/.test(productId)) return fail('পণ্য চেনা যায়নি');
      if (text.length < 2) return fail('রিভিউ লিখুন');

      const phone = verifyCustomerToken(String(body?.token || ''));
      if (!phone) return fail('রিভিউ দিতে আগে লগইন করুন', 401);
      if (!(await allowed(admin, `review:${phone}`, 20, 3600))) return tooMany();

      // নাম অ্যাকাউন্ট থেকে, ব্রাউজার থেকে নয়
      const { data: c } = await admin.from('customers').select('name').eq('phone', phone).maybeSingle();
      const { error } = await admin.from('reviews').insert({
        product_id: productId, customer_phone: phone, customer_name: c?.name || 'কাস্টমার', review: text,
      });
      if (error) {
        console.error('review add error:', error.message);
        return fail('রিভিউ পাঠানো যায়নি', 500);
      }
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete') {
      const id = body?.id;
      if (id == null) return fail('রিভিউ চেনা যায়নি');
      const { data: r } = await admin.from('reviews').select('id, customer_phone').eq('id', id).maybeSingle();
      if (!r) return fail('রিভিউ পাওয়া যায়নি', 404);

      // অ্যাডমিন যেকোনোটা, কাস্টমার শুধু নিজেরটা
      if (!(await requireAdmin(request, admin))) {
        const phone = verifyCustomerToken(String(body?.token || ''));
        if (!phone || phone !== r.customer_phone) return fail('অনুমতি নেই', 403);
      }
      const { error } = await admin.from('reviews').delete().eq('id', r.id);
      if (error) return fail('মোছা যায়নি', 500);
      return NextResponse.json({ ok: true });
    }

    return fail('অজানা কাজ');
  } catch (e) {
    console.error('review route error:', e);
    return fail('কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন', 500);
  }
}