import { NextResponse } from 'next/server';
import { getAdminClient, requireAdmin, revokeUserSessions } from '../../_lib/adminAuth';
import { rolesOf } from '../../_lib/roles';

export const runtime = 'nodejs';

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });
const EMAIL_RE = /^[^\s@,()]+@[^\s@,()]+\.[^\s@,()]+$/;

async function findUserByEmail(admin: any, email: string) {
  for (let page = 1; page <= 10; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    const users = data?.users || [];
    const found = users.find((u: any) => String(u.email || '').toLowerCase() === email);
    if (found) return found;
    if (users.length < 200) return null;
  }
  return null;
}

export async function POST(request: Request) {
  try {
    const admin = getAdminClient();
    if (!(await requireAdmin(request, admin))) {
      return fail('অনুমতি নেই। অ্যাডমিন হিসেবে নতুন করে লগইন করুন।', 401);
    }

    const b = await request.json().catch(() => ({}));
    const action = String(b?.action || '');

    // ----- নতুন সেলার যোগ -----
    if (action === 'add_seller') {
      const name = String(b?.name || '').trim().slice(0, 100);
      const phone = String(b?.phone || '').replace(/[^\d+]/g, '').slice(0, 15);
      const email = String(b?.email || '').trim().toLowerCase().slice(0, 120);
      const address = String(b?.address || '').trim().slice(0, 300);
      const shop = String(b?.shopName || '').trim().slice(0, 100);
      const branchId = Number(b?.branchId);
      const bkash = String(b?.bkash || '').replace(/[^\d+]/g, '').slice(0, 15);
      const nid = String(b?.nid || '').trim().slice(0, 30);
      const bank = String(b?.bank || '').trim().slice(0, 100);
      const password = String(b?.password || '');

      if (!name || !phone || !email || !shop || !branchId) return fail('নাম, ফোন, ইমেইল, দোকানের নাম আর শাখা দিন');
      if (phone.length < 11) return fail('সঠিক ফোন নম্বর দিন');
      if (!EMAIL_RE.test(email)) return fail('সঠিক ইমেইল দিন');

      const { data: br } = await admin.from('branches').select('id').eq('id', branchId).maybeSingle();
      if (!br) return fail('শাখা পাওয়া যায়নি');

      let user = await findUserByEmail(admin, email);
      let created = false;
      if (!user) {
        if (password.length < 8) return fail('নতুন অ্যাকাউন্টের জন্য কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন');
        const c = await admin.auth.admin.createUser({ email, password, email_confirm: true });
        if (c.error || !c.data?.user) return fail('অ্যাকাউন্ট বানানো যায়নি: ' + (c.error?.message || ''), 500);
        user = c.data.user;
        created = true;
      } else {
        const { data: dup } = await admin.from('sellers').select('id').eq('profile_id', user.id).limit(1);
        if (dup && dup.length > 0) return fail('এই ইমেইলে সেলার আগেই আছে');
      }

      // প্রোফাইল আগে থাকলে বদলানো হয় না
      await admin.from('profiles').upsert({ id: user.id, full_name: name, phone, role: 'seller' }, { onConflict: 'id', ignoreDuplicates: true });

      const { data: row, error } = await admin.from('sellers').insert({
        profile_id: user.id, shop_name: shop, nid_number: nid || null, bkash_number: bkash || null,
        bank_account: bank || null, is_approved: true, is_blocked: false, branch_id: branchId,
        email, address: address || null,
      }).select('id').single();

      if (error || !row) {
        if (created) await admin.auth.admin.deleteUser(user.id);
        return fail('সেলার যোগ করা যায়নি: ' + (error?.message || ''), 500);
      }

      await admin.from('seller_wallet').upsert(
        { seller_id: row.id, total_earned: 0, available_balance: 0, on_hold: 0 },
        { onConflict: 'seller_id', ignoreDuplicates: true }
      );
      return NextResponse.json({ ok: true, linkedExisting: !created });
    }

    // ----- বিদ্যমান সেলারের কাজ -----
    const sellerId = String(b?.sellerId || '');
    if (!sellerId) return fail('সেলার চেনা যায়নি');
    const { data: s } = await admin.from('sellers').select('id, profile_id').eq('id', sellerId).maybeSingle();
    if (!s) return fail('সেলার পাওয়া যায়নি', 404);

    const { data: au } = await admin.auth.admin.getUserById(s.profile_id);
    const email = String(au?.user?.email || '');
    const roles = await rolesOf(admin, s.profile_id, email);
    const others = roles.isAdmin || roles.riderIds.length > 0 || roles.editorIds.length > 0;

    if (action === 'approve' || action === 'unblock') {
      const { error } = await admin.from('sellers').update({ is_approved: true, is_blocked: false }).eq('id', s.id);
      if (error) return fail('চালু করা যায়নি: ' + error.message, 500);
      return NextResponse.json({ ok: true });
    }

    if (action === 'block') {
      const { error } = await admin.from('sellers').update({ is_approved: false, is_blocked: true }).eq('id', s.id);
      if (error) return fail('ব্লক করা যায়নি: ' + error.message, 500);
      if (!others) await revokeUserSessions(admin, s.profile_id);
      return NextResponse.json({ ok: true });
    }

    if (action === 'reset_password') {
      if (roles.isAdmin) return fail('এটা অ্যাডমিনের অ্যাকাউন্ট। "পাসওয়ার্ড ভুলে গেছেন?" ব্যবহার করুন।');
      const password = String(b?.password || '');
      if (password.length < 8) return fail('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের দিন');
      const { error } = await admin.auth.admin.updateUserById(s.profile_id, { password });
      if (error) return fail('পাসওয়ার্ড বদলানো যায়নি: ' + error.message, 500);
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete') {
      const [{ count: tx }, { count: wd }] = await Promise.all([
        admin.from('transactions').select('id', { count: 'exact', head: true }).eq('seller_id', s.id),
        admin.from('withdrawal_requests').select('id', { count: 'exact', head: true }).eq('seller_id', s.id),
      ]);
      if ((tx || 0) > 0 || (wd || 0) > 0) return fail('এই সেলারের লেনদেন আছে, মোছা যাবে না। ব্লক করুন।');
      await admin.from('seller_wallet').delete().eq('seller_id', s.id);
      const { error } = await admin.from('sellers').delete().eq('id', s.id);
      if (error) return fail('এই সেলারের পণ্য বা অন্য তথ্য আছে, মোছা যাবে না। ব্লক করুন।');
      if (!others) await admin.auth.admin.deleteUser(s.profile_id);
      return NextResponse.json({ ok: true, keptAccount: others });
    }

    return fail('অজানা কাজ');
  } catch (e) {
    console.error('seller-action error:', e);
    return fail('কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন', 500);
  }
}