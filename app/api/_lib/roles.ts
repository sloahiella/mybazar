// এই লগইনে আর কোন কোন ভূমিকা আছে (ভূমিকা সরানোর সময় অন্য ভূমিকা যেন না ভাঙে)
export async function rolesOf(admin: any, userId: string, email: string) {
  const [adm, sel, rid, edi] = await Promise.all([
    admin.from('admins').select('email'),
    admin.from('sellers').select('id').eq('profile_id', userId).limit(1),
    admin.from('riders').select('id').eq('user_id', userId),
    admin.from('page_editors').select('id').eq('user_id', userId),
  ]);
  return {
    isAdmin: (adm.data || []).some((a: any) => String(a.email || '').toLowerCase() === String(email || '').toLowerCase()),
    isSeller: (sel.data?.length ?? 0) > 0,
    riderIds: (rid.data || []).map((r: any) => r.id as number),
    editorIds: (edi.data || []).map((e: any) => e.id as number),
  };
}