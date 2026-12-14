import { NextResponse } from 'next/server';
import { getAdminClient } from '../../_lib/adminAuth';
import { clientIp, allowed, tooMany } from '../../_lib/rateLimit';
import { verifyCustomerToken } from '../../_lib/customerToken';

export const runtime = 'nodejs';

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });
const isWeight = (unit: any) => ['kg', 'liter', 'l'].includes(String(unit || '').toLowerCase().trim());
const finalPrice = (price: any, discount: any) => {
  const p = Number(price) || 0;
  const d = Number(discount) || 0;
  return d > 0 ? Math.round(p * (1 - d / 100)) : p;
};
const mohaOut = (s: any) => /out|unavailable/i.test(String(s || ''));

export async function POST(request: Request) {
  try {
    const admin = getAdminClient();
    const body = await request.json().catch(() => ({}));
    const c = body?.customer || {};
    const cart: any[] = Array.isArray(body?.cart) ? body.cart : [];

    // কাস্টমারের পরিচয়: ওটিপি লগইনের টোকেন
    const tokenPhone = verifyCustomerToken(String(body?.token || ''));
    if (!tokenPhone) return fail('আপনার লগইনের মেয়াদ শেষ বা মিলছে না। লগআউট করে আবার লগইন করুন।', 401);

    const ip = clientIp(request);
    if (!(await allowed(admin, `order-ip:${ip}`, 40, 3600))) return tooMany();
    if (!(await allowed(admin, `order-phone:${tokenPhone}`, 20, 3600))) return tooMany();

    const name = String(c.name || '').trim().slice(0, 100);
    const formPhone = String(c.phone || '').trim().slice(0, 20);
    const email = String(c.email || '').trim().slice(0, 120);
    const district = String(c.district || '').trim().slice(0, 60);
    const upazila = String(c.upazila || '').trim().slice(0, 60);
    let address = String(c.address || '').trim().slice(0, 400);
    const vehicle = String(c.vehicle_number || '').trim().slice(0, 30);
    const payment = String(c.payment || '').trim();
    const txn = String(c.transaction_id || '').trim().slice(0, 60);
    const branchId = Number(body?.branch_id);

    if (!name || !formPhone || !address) return fail('নাম, ফোন নম্বর এবং ঠিকানা আবশ্যক!');
    if (!['cod', 'bkash', 'nagad'].includes(payment)) return fail('পেমেন্টের ধরন ঠিক নেই');
    if ((payment === 'bkash' || payment === 'nagad') && !txn) return fail('বিকাশ/নগদ এ পেমেন্ট করলে Transaction ID দিতে হবে!');
    if (!branchId) return fail('শাখা চেনা যায়নি');
    if (cart.length === 0 || cart.length > 60) return fail('ঝুড়ি খালি বা অনেক বড়');

    // অর্ডারের ফোন সবসময় অ্যাকাউন্টের নম্বর। ফর্মে অন্য নম্বর দিলে ঠিকানার সাথে লেখা থাকবে
    if (formPhone !== tokenPhone) address = `${address} (যোগাযোগ: ${formPhone})`.slice(0, 450);

    const { data: br } = await admin.from('branches').select('id, is_active').eq('id', branchId).maybeSingle();
    if (!br) return fail('শাখা পাওয়া যায়নি');
    if (br.is_active === false) return fail('এই শাখা এখন অর্ডার নিচ্ছে না');

    const lines = cart.map((l: any) => ({
      id: String(l?.id ?? ''),
      qty: Number(l?.qty),
      size: l?.selectedSize ? String(l.selectedSize).slice(0, 30) : null,
    }));
    if (lines.some((l) => !l.id || !(l.qty > 0) || l.qty > 10000)) return fail('ঝুড়ির তথ্যে সমস্যা আছে, আবার চেষ্টা করুন');

    const ownIds = Array.from(new Set(lines.filter((l) => !l.id.startsWith('moha-')).map((l) => Number(l.id)))).filter((n) => Number.isFinite(n) && n > 0);
    const mohaIds = Array.from(new Set(lines.filter((l) => l.id.startsWith('moha-')).map((l) => Number(l.id.replace('moha-', ''))))).filter((n) => Number.isFinite(n) && n > 0);
    if (mohaIds.length > 0 && branchId !== 1) return fail('এই পণ্য এই শাখায় পাওয়া যায় না');

    const ownRes: any = ownIds.length
      ? await admin.from('products').select('id, name, product_code,price_per_unit, discount_percent, unit, image_url, page_id, seller_id, is_active, branch_id').in('id', ownIds)
      : { data: [] };
    const mohaRes: any = mohaIds.length
      ? await admin.from('mohasagor_assignments').select('mohasagor_product_id, custom_price, discount_percent, product_data, page_id').in('mohasagor_product_id', mohaIds)
      : { data: [] };

    const ownMap = new Map<string, any>((ownRes.data || []).map((p: any) => [String(p.id), p]));
       const mohaMap = new Map<string, any>((mohaRes.data || []).map((a: any) => [String(a.mohasagor_product_id), a]));

    // কেনা দাম আলাদা শুধু-সার্ভারের টেবিল থেকে
    const [pcRes, mcRes]: any[] = await Promise.all([
      ownIds.length ? admin.from('product_costs').select('product_id, cost_price').in('product_id', ownIds) : Promise.resolve({ data: [] }),
      mohaIds.length ? admin.from('mohasagor_costs').select('mohasagor_product_id, cost_price').in('mohasagor_product_id', mohaIds) : Promise.resolve({ data: [] }),
    ]);
    const ownCost = new Map<string, any>((pcRes.data || []).map((r: any) => [String(r.product_id), r.cost_price]));
    const mohaCost = new Map<string, any>((mcRes.data || []).map((r: any) => [String(r.mohasagor_product_id), r.cost_price]));

    // কাঁচা বাজারের পেজ চেনা
    const pageIds = Array.from(new Set([...(ownRes.data || []).map((p: any) => p.page_id), ...(mohaRes.data || []).map((a: any) => a.page_id)].filter(Boolean)));
    const kachaPages = new Set<string>();
    if (pageIds.length > 0) {
      const { data: pg } = await admin.from('pages').select('id, is_kacha_bazar').in('id', pageIds as any[]);
      (pg || []).forEach((p: any) => { if (p.is_kacha_bazar) kachaPages.add(String(p.id)); });
    }

    const items: any[] = [];
    let total = 0;
    let kachaProfit = 0;

    for (const l of lines) {
      let unitPrice = 0;
      let unit: any = 'pcs';
      let pname = '';
      let pimg: any = null;
      let pcode: any = null;
      let sellerId: any = null;
      let pageId: any = null;
      let cost: any = null;
      let productId: any = null;

      if (l.id.startsWith('moha-')) {
        const a = mohaMap.get(String(Number(l.id.replace('moha-', ''))));
        const pd = a?.product_data;
        if (!a || !pd) return fail('একটি পণ্য আর পাওয়া যাচ্ছে না। ঝুড়ি থেকে সরিয়ে আবার চেষ্টা করুন।');
        if (mohaOut(pd.stock_status)) return fail(`"${pd.name}" এখন স্টকে নেই`, 409);
        unitPrice = finalPrice(a.custom_price != null ? a.custom_price : pd.price, a.discount_percent);
        pname = String(pd.name || '');
        pimg = pd.thumbnail_img || null;
        pcode = String(pd.product_code ?? l.id.replace('moha-', ''));
        pageId = a.page_id;
       cost = mohaCost.get(String(Number(l.id.replace('moha-', ''))));
      } else {
        const p = ownMap.get(String(Number(l.id)));
        if (!p || p.is_active === false) return fail('একটি পণ্য আর পাওয়া যাচ্ছে না। ঝুড়ি থেকে সরিয়ে আবার চেষ্টা করুন।');
        if (Number(p.branch_id) !== branchId) return fail('একটি পণ্য এই শাখার নয়');
        unitPrice = finalPrice(p.price_per_unit, p.discount_percent);
        unit = p.unit;
        pname = String(p.name || '');
        pimg = p.image_url || null;
        pcode = p.product_code || null;
        sellerId = p.seller_id || null;
        pageId = p.page_id;
       cost = ownCost.get(String(p.id));
        productId = p.id;
      }

      let qty = l.qty;
      if (isWeight(unit)) qty = Math.round(qty * 1000) / 1000;
      else if (!Number.isInteger(qty)) return fail(`"${pname}"-এর পরিমাণ পূর্ণসংখ্যা হতে হবে`);
      if (!(qty > 0)) return fail('পরিমাণ ঠিক নেই');
      if (!(unitPrice > 0)) return fail(`"${pname}"-এর দাম ঠিক নেই`);

      total += unitPrice * qty;
      const isKacha = pageId != null && kachaPages.has(String(pageId));
      if (isKacha && cost != null && Number.isFinite(Number(cost))) kachaProfit += (unitPrice - Number(cost)) * qty;

      items.push({
        product_id: productId,
        quantity: qty,
        price: unitPrice,
        product_name: pname,
        product_image: pimg,
        product_code: pcode,
        selected_size: l.size,
        is_kacha_bazar: isKacha,
        seller_id: sellerId,
      });
    }

    total = Math.round(total * 100) / 100;
    kachaProfit = Math.round(kachaProfit * 100) / 100;

    const { data: orderId, error } = await admin.rpc('create_order_atomic', {
      p_order: {
        branch_id: branchId, customer_name: name, customer_email: email, customer_phone: tokenPhone,
        district, upazila, address, vehicle_number: vehicle, payment_method: payment,
        transaction_id: txn, total_amount: total,
      },
      p_items: items,
      p_kacha_profit: kachaProfit,
    });

    if (error) {
      const m = String(error.message || '');
      if (m.includes('OUT_OF_STOCK:')) {
        const nm = m.split('OUT_OF_STOCK:')[1]?.trim() || 'একটি পণ্য';
        return fail(`দুঃখিত, "${nm}"-এর স্টক যথেষ্ট নেই। পরিমাণ কমিয়ে বা ঝুড়ি ঠিক করে আবার চেষ্টা করুন।`, 409);
      }
      if (m.includes('VEHICLE_REQUIRED')) return fail('গাড়ির নম্বর বাছাই করতে হবে।', 400);
      if (m.includes('VEHICLE_INVALID')) return fail('এই গাড়ির নম্বরে কোনো চালু রাইডার নেই। নম্বরটা আবার দেখে ঠিকভাবে লিখুন।', 400);
      console.error('create_order_atomic error:', m);
      return fail('অর্ডার করতে সমস্যা হয়েছে! আবার চেষ্টা করুন।', 500);
    }

    return NextResponse.json({ ok: true, orderId, total });
  } catch (e) {
    console.error('order create error:', e);
    return fail('কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন', 500);
  }
}