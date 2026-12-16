import { NextResponse } from 'next/server';
import { getAdminClient, requireAdmin } from '../_lib/adminAuth';
import { allowed, tooMany } from '../_lib/rateLimit';
import { verifyCustomerToken } from '../_lib/customerToken';

export const runtime = 'nodejs';

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });
// একই নম্বর যেভাবেই লেখা হোক (01..., +8801..., 8801...) এক ভোটার
const canon = (p: string) => String(p || '').replace(/\D/g, '').slice(-10);
const NOT_BOUGHT = 'শুধু যিনি এই পণ্য কিনে ডেলিভারি পেয়েছেন, তিনিই রেটিং দিতে পারবেন।';

export async function POST(request: Request) {
  try {
    const admin = getAdminClient();
    const body = await request.json().catch(() => ({}));
    const action = String(body?.action || 'set');
    const productId = String(body?.productId || '').trim().slice(0, 40);
    if (!/^(moha-)?\d+$/.test(productId)) return fail('পণ্য চেনা যায়নি');
    if (!['set', 'remove', 'mine'].includes(action)) return fail('অজানা কাজ');

    // কে: অ্যাডমিন (এক ভোট) বা লগইন-করা কাস্টমার (ফোন ধরে এক ভোট)
    let raterKey = '';
    let phone = '';
    let isAdminUser = false;
    if (await requireAdmin(request, admin)) {
      raterKey = 'admin';
      isAdminUser = true;
    } else {
      phone = verifyCustomerToken(String(body?.token || '')) || '';
      if (!phone) return fail('রেটিং দিতে আগে লগইন করুন', 401);
      const mineOnly = action === 'mine';
      if (!(await allowed(admin, `${mineOnly ? 'rate-mine' : 'rate'}:${canon(phone)}`, mineOnly ? 600 : 60, 3600))) return tooMany();
      raterKey = 'c:' + canon(phone);
    }

    const readStats = async () => {
      const { data: st } = await admin.from('product_rating_stats').select('avg_rating, votes').eq('product_id', productId).maybeSingle();
      return { avg: Number(st?.avg_rating) || 0, votes: st?.votes || 0 };
    };

    if (action === 'mine') {
      const { data: r } = await admin.from('product_ratings').select('rating').eq('product_id', productId).eq('rater_key', raterKey).maybeSingle();
      let canRate = true;
      if (!isAdminUser) {
        const { data: b } = await admin.rpc('customer_bought_product', { p_phone: phone, p_pid: productId });
        canRate = b === true;
      }
      return NextResponse.json({ ok: true, mine: r?.rating || 0, canRate });
    }

    if (action === 'remove') {
      const { error } = await admin.from('product_ratings').delete().eq('product_id', productId).eq('rater_key', raterKey);
      if (error) {
        console.error('rating remove error:', error.message);
        return fail('রেটিং সরানো যায়নি', 500);
      }
      return NextResponse.json({ ok: true, ...(await readStats()), mine: 0 });
    }

    // set
    const rating = Math.round(Number(body?.rating));
    if (!(rating >= 1 && rating <= 5)) return fail('সঠিক রেটিং দিন');

    let exists = false;
    if (productId.startsWith('moha-')) {
      const { data } = await admin.from('mohasagor_assignments').select('mohasagor_product_id').eq('mohasagor_product_id', Number(productId.slice(5))).maybeSingle();
      exists = !!data;
    } else {
      const { data } = await admin.from('products').select('id').eq('id', Number(productId)).maybeSingle();
      exists = !!data;
    }
    if (!exists) return fail('পণ্য পাওয়া যায়নি', 404);

    if (!isAdminUser) {
      const { data: bought, error: bErr } = await admin.rpc('customer_bought_product', { p_phone: phone, p_pid: productId });
      if (bErr) {
        console.error('bought check error:', bErr.message);
        return fail('এখন যাচাই করা যাচ্ছে না, একটু পরে চেষ্টা করুন', 500);
      }
      if (bought !== true) return fail(NOT_BOUGHT, 403);
    }

    const { error } = await admin.from('product_ratings').upsert(
      { product_id: productId, rater_key: raterKey, rating, updated_at: new Date().toISOString() },
      { onConflict: 'product_id,rater_key' }
    );
    if (error) {
      console.error('rating set error:', error.message);
      return fail('রেটিং দেওয়া যায়নি', 500);
    }
    return NextResponse.json({ ok: true, ...(await readStats()), mine: rating });
  } catch (e) {
    console.error('rating route error:', e);
    return fail('কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন', 500);
  }
}