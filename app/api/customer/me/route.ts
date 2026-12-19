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
    if (!(await allowed(admin, `cust-me:${phone}`, 300, 3600))) return tooMany();

    const { data, error } = await admin
      .from('customers')
           .select('name, phone, email, district, upazila, address, vehicle_number')
      .eq('phone', phone)
      .maybeSingle();
    if (error || !data) return NextResponse.json({ ok: false, message: 'অ্যাকাউন্ট পাওয়া যায়নি' }, { status: 404 });
    return NextResponse.json({ ok: true, customer: data });
  } catch (e) {
    console.error('customer me error:', e);
    return NextResponse.json({ ok: false, message: 'কিছু একটা সমস্যা হয়েছে' }, { status: 500 });
  }
}