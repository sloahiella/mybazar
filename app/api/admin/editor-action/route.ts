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

    if (action === 'list') {
      const pageId = Number(b?.pageId);
      if (!pageId) return fail('পেজ চেনা যায়নি');
      const { data } = await admin
        .from('page_editors')
        .select('id, user_id, email, name, phone, address, is_blocked, created_at')
        .eq('page_id', pageId)
        .order('created_at', { ascending: true });
      return NextResponse.json({ ok: true, editors: data || [] });
    }

    if (action === 'add_editor') {
      const pageId = Number(b?.pageId);
      const name = String(b?.name || '').trim().slice(0, 100);
      const phone = String(b?.phone || '').replace(/[^\d+]/g, '').slice(0, 15);
      const email = String(b?.email || '').trim().toLowerCase().slice(0, 120);
      const address = String(b?.address || '').trim().slice(0, 300);
      const password = String(b?.password || '');

      if (!pageId) return fail('পেজ চেনা যায়নি');
      if (!name || !phone || !email) return fail('নাম, ফোন আর ইমেইল দিন');
      if (phone.length < 11) return fail('সঠিক ফোন নম্বর দিন');
      if (!EMAIL_RE.test(email)) return fail('সঠিক ইমেইল দিন');

      const { data: pg } = await admin.from('pages').select('id').eq('id', pageId).maybeSingle();
      if (!pg) return fail('পেজ পাওয়া যায়নি', 404);

      let user = await findUserByEmail(admin, email);
      let created = false;
      if (!user) {
        if (password.length < 8) return fail('নতুন অ্যাকাউন্টের জন্য কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন');
        const c = await admin.auth.admin.createUser({ email, password, email_confirm: true });
        if (c.error || !c.data?.user) return fail('অ্যাকাউন্ট বানানো যায়নি: ' + (c.error?.message || ''), 500);
        user = c.data.user;
        created = true;
      }

      const { error } = await admin.from('page_editors').insert({
        page_id: pageId, user_id: user.id, email, name, phone, address: address || null,
      });
      if (error) {
        if (created) await admin.auth.admin.deleteUser(user.id);
        const dup = String(error.message || '').toLowerCase().includes('duplicate');
        return fail(dup ? 'এই ইমেইল এই পেজের এডিটর আগেই আছে' : 'যোগ করা যায়নি: ' + error.message, dup ? 400 : 500);
      }
      return NextResponse.json({ ok: true, linkedExisting: !created });
    }

    const editorId = Number(b?.editorId);
    if (!editorId) return fail('এডিটর চেনা যায়নি');
    const { data: ed } = await admin.from('page_editors').select('id, user_id, email').eq('id', editorId).maybeSingle();
    if (!ed) return fail('এডিটর পাওয়া যায়নি', 404);

    const roles = await rolesOf(admin, ed.user_id, String(ed.email || ''));
   const others = roles.isAdmin || roles.isSeller || roles.riderIds.length > 0 || roles.editorIds.some((id: number) => id !== editorId);

    if (action === 'block') {
      const { error } = await admin.from('page_editors').update({ is_blocked: true }).eq('id', editorId);
      if (error) return fail('ব্লক করা যায়নি: ' + error.message, 500);
      if (!others) await revokeUserSessions(admin, ed.user_id);
      return NextResponse.json({ ok: true });
    }

    if (action === 'unblock') {
      const { error } = await admin.from('page_editors').update({ is_blocked: false }).eq('id', editorId);
      if (error) return fail('চালু করা যায়নি: ' + error.message, 500);
      return NextResponse.json({ ok: true });
    }

    if (action === 'delete') {
      const { error } = await admin.from('page_editors').delete().eq('id', editorId);
      if (error) return fail('মোছা যায়নি: ' + error.message, 500);
      if (!others) await admin.auth.admin.deleteUser(ed.user_id);
      return NextResponse.json({ ok: true, keptAccount: others });
    }

    if (action === 'reset_password') {
      if (roles.isAdmin) return fail('এটা অ্যাডমিনের অ্যাকাউন্ট। "পাসওয়ার্ড ভুলে গেছেন?" ব্যবহার করুন।');
      const password = String(b?.password || '');
      if (password.length < 8) return fail('পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের দিন');
      const { error } = await admin.auth.admin.updateUserById(ed.user_id, { password });
      if (error) return fail('পাসওয়ার্ড বদলানো যায়নি: ' + error.message, 500);
      return NextResponse.json({ ok: true });
    }

    return fail('অজানা কাজ');
  } catch (e) {
    console.error('editor-action error:', e);
    return fail('কিছু একটা সমস্যা হয়েছে, আবার চেষ্টা করুন', 500);
  }
}