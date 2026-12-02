import { NextResponse } from 'next/server';
import { getAdminClient } from '../../_lib/adminAuth';
import { allowed, tooMany } from '../../_lib/rateLimit';
import { verifyCustomerToken } from '../../_lib/customerToken';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const admin = getAdminClient();
    const body = await request.json().catch(() => ({}));
    const phone = verifyCustomerToken(String(body?.token || ''));
    if (!phone) return NextResponse.json({ ok: false, message: 'আবার লগইন করুন' }, { status: 401 });
    if (!(await allowed(admin, `orders-mine:${phone}`, 120, 3600))) return tooMany();

    // লাভ, সেলারের পরিচয়ের মতো ভেতরের ঘর বাদ: কাস্টমার শুধু নিজের দেখার তথ্য পায়
    const { data, error } = await admin
      .from('orders')
      .select('id, branch_id, customer_name, customer_phone, customer_email, district, upazila, address, payment_method, transaction_id, total_amount, status, created_at, tracking_url, delivery_charge, order_items(id, order_id, product_id, quantity, price, product_name, product_image, product_code, selected_size, is_kacha_bazar, products(name, name_bn, unit, image_url, product_code))')
      .eq('customer_phone', phone)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('orders mine error:', error.message);
      return NextResponse.json({ ok: false, message: 'অর্ডার আনা যায়নি' }, { status: 500 });
    }
    return NextResponse.json({ ok: true, orders: data || [] });
  } catch (e) {
    console.error('orders mine error:', e);
    return NextResponse.json({ ok: false, message: 'কিছু একটা সমস্যা হয়েছে' }, { status: 500 });
  }
}