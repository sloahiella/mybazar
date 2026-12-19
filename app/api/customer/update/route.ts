import { NextResponse } from 'next/server';
import { getAdminClient } from '../../_lib/adminAuth';
import { allowed, tooMany } from '../../_lib/rateLimit';
import { verifyCustomerToken } from '../../_lib/customerToken';

export const runtime = 'nodejs';

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

export async function POST(request: Request) {
  try {
    const admin = getAdminClient();
    const body = await request.json().catch(() => ({}));
    const phone = verifyCustomerToken(String(body?.token || ''));
    if (!phone) return fail('আবার লগইন করুন', 401);
    if (!(await allowed(admin, `cust-update:${phone}`, 30, 3600))) return tooMany();

    // শুধু এই দুটো বদলানো যায়। নাম, ফোন, ইমেইল, জেলা, উপজেলা পাঠালেও উপেক্ষা করা হয়
    const address = String(body?.address || '').trim().slice(0, 300);
    let vehicle = String(body?.vehicle_number || '').trim().slice(0, 30);
    if (address.length < 3) return fail('বিস্তারিত ঠিকানা লিখুন');

    // গাড়ির নম্বর দিলে অবশ্যই চালু রাইডারের নম্বর হতে হবে (খালি রাখা যায়)
    if (vehicle) {
      const { data: rs } = await admin.from('riders').select('vehicle_number, is_blocked').eq('is_approved', true);
      const match = (rs || []).find((r: any) => !r.is_blocked && String(r.vehicle_number || '').trim().toLowerCase() === vehicle.toLowerCase());
      if (!match) return fail('এই গাড়ির নম্বরে কোনো চালু রাইডার নেই। নম্বরটা আবার দেখে লিখুন।');
      vehicle = String(match.vehicle_number);
    }

    const { data, error } = await admin
      .from('customers')
      .update({ address, vehicle_number: vehicle || null, updated_at: new Date().toISOString() })
      .eq('phone', phone)
      .select('name, phone, email, district, upazila, address, vehicle_number')
      .maybeSingle();
    if (error || !data) {
      console.error('customer update error:', error?.message);
      return fail('সেভ করা যায়নি', 500);
    }
    return NextResponse.json({ ok: true, customer: data });
  } catch (e) {
    console.error('customer update error:', e);
    return fail('কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন', 500);
  }
}