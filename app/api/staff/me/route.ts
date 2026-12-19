import { NextResponse } from 'next/server';
import { getAdminClient } from '../../_lib/adminAuth';
import { rolesOf } from '../../_lib/roles';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const admin = getAdminClient();
    const jwt = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!jwt) return NextResponse.json({ ok: false, message: 'আবার লগইন করুন' }, { status: 401 });
    const { data: u } = await admin.auth.getUser(jwt);
    const user = u?.user;
    if (!user) return NextResponse.json({ ok: false, message: 'আবার লগইন করুন' }, { status: 401 });

    const email = String(user.email || '');
    // শুধু নিজের তথ্য। এনআইডি বা ব্যাংকের তথ্য এখানে আসে না
    const [roles, riders, editors, seller, prof] = await Promise.all([
      rolesOf(admin, user.id, email),
      admin.from('riders').select('name, phone, address, vehicle_number, is_approved, is_blocked').eq('user_id', user.id),
      admin.from('page_editors').select('name, phone, address, is_blocked, page_id').eq('user_id', user.id),
      admin.from('sellers').select('shop_name, address, bkash_number, branch_id, is_approved, is_blocked').eq('profile_id', user.id).maybeSingle(),
      admin.from('profiles').select('full_name, phone').eq('id', user.id).maybeSingle(),
    ]);

    const pageIds = (editors.data || []).map((e: any) => e.page_id).filter(Boolean);
    const { data: pgs } = pageIds.length ? await admin.from('pages').select('id, name, name_bn').in('id', pageIds) : { data: [] as any[] };
    const pageName = (id: any) => { const p = (pgs || []).find((x: any) => String(x.id) === String(id)); return p ? (p.name_bn || p.name) : ''; };

    let branchName = '';
    if (seller.data?.branch_id) {
      const { data: b } = await admin.from('branches').select('name').eq('id', seller.data.branch_id).maybeSingle();
      branchName = b?.name || '';
    }

    return NextResponse.json({
      ok: true,
      email,
      isAdmin: roles.isAdmin,
      riders: riders.data || [],
      editors: (editors.data || []).map((e: any) => ({ ...e, page_name: pageName(e.page_id) })),
      seller: seller.data ? { ...seller.data, branch_name: branchName, name: prof.data?.full_name || '', phone: prof.data?.phone || '' } : null,
    });
  } catch (e) {
    console.error('staff me error:', e);
    return NextResponse.json({ ok: false, message: 'কিছু একটা সমস্যা হয়েছে' }, { status: 500 });
  }
}