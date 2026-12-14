'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'

export default function SellerAdmin() {
  const [sellers, setSellers] = useState<any[]>([])
  const [branches, setBranches] = useState<any[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [adding, setAdding] = useState(false)
  const empty = { name: '', phone: '', email: '', address: '', shopName: '', branchId: '', bkash: '', nid: '', bank: '', password: '' }
  const [f, setF] = useState(empty)

  async function load() {
    const { data } = await supabase
      .from('sellers')
      .select('id, shop_name, email, address, bkash_number, is_approved, is_blocked, branch_id, created_at, profiles(full_name, phone)')
      .order('created_at', { ascending: false })
    if (data) setSellers(data)
  }

  useEffect(() => {
    load()
    supabase.from('branches').select('id, name').order('id').then(({ data }) => { if (data) setBranches(data) })
    const ch = supabase.channel('sellers-live-' + Date.now())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sellers' }, () => load())
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [])

  async function api(body: any) {
    const { data: { session } } = await supabase.auth.getSession()
    try {
      const res = await fetch('/api/admin/seller-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token || ''}` },
        body: JSON.stringify(body),
      })
      return await res.json()
    } catch (e) {
      return { ok: false, message: 'নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন' }
    }
  }

  async function act(action: string, sellerId: string, extra: any = {}) {
    setBusy(sellerId)
    const r = await api({ action, sellerId, ...extra })
    if (!r.ok) alert(r.message || 'কাজটি করা যায়নি')
    else if (action === 'reset_password') alert('✅ পাসওয়ার্ড বদলানো হয়েছে। সেলারকে জানিয়ে দিন।')
    else if (action === 'delete' && r.keptAccount) alert('সেলার ভূমিকা সরানো হয়েছে। এই ইমেইলের অন্য ভূমিকা আছে, তাই অ্যাকাউন্ট রাখা হয়েছে।')
    setBusy(null)
    load()
  }

  async function addSeller() {
    if (!f.name.trim() || !f.phone.trim() || !f.email.trim() || !f.shopName.trim() || !f.branchId) { alert('নাম, ফোন, ইমেইল, দোকানের নাম আর শাখা দিন'); return }
    setAdding(true)
    const r = await api({ action: 'add_seller', ...f })
    if (!r.ok) alert(r.message || 'যোগ করা যায়নি')
    else {
      alert(r.linkedExisting ? '✅ সেলার যোগ হয়েছে। এই ইমেইলে আগে থেকেই অ্যাকাউন্ট ছিল, তাই সেটার সাথে যুক্ত করা হয়েছে (পাসওয়ার্ড অপরিবর্তিত)।' : '✅ নতুন সেলার অ্যাকাউন্ট তৈরি হয়েছে।')
      setF(empty)
      setShowAdd(false)
    }
    setAdding(false)
    load()
  }

  function resetPassword(s: any, name: string) {
    const p = prompt(`${name}-এর নতুন পাসওয়ার্ড দিন (কমপক্ষে ৮ অক্ষর):`)
    if (!p) return
    act('reset_password', s.id, { password: p })
  }

  const btn = (bg: string): any => ({ background: bg, color: 'white', border: 'none', borderRadius: '8px', padding: '6px 10px', fontSize: '12px', cursor: 'pointer' })
  const inp: any = { border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '13px', boxSizing: 'border-box', outline: 'none', color: '#1f2937', marginBottom: '8px' }
  const fields: [keyof typeof f, string, string][] = [
    ['name', 'নাম *', 'text'],
    ['phone', 'ফোন নম্বর *', 'tel'],
    ['email', 'ইমেইল (Gmail) *', 'email'],
    ['address', 'ঠিকানা', 'text'],
    ['shopName', 'দোকানের নাম *', 'text'],
    ['bkash', 'বিকাশ নম্বর', 'tel'],
    ['nid', 'এনআইডি নম্বর (ঐচ্ছিক)', 'text'],
    ['bank', 'ব্যাংক অ্যাকাউন্ট (ঐচ্ছিক)', 'text'],
    ['password', 'পাসওয়ার্ড (নতুন হলে, কমপক্ষে ৮ অক্ষর)', 'text'],
  ]

  return (
    <div style={{ padding: '0 16px 16px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <button onClick={() => setShowAdd(!showAdd)} style={{ ...btn('#db2777'), padding: '10px', fontSize: '13px' }}>{showAdd ? '✕ বন্ধ করুন' : '➕ সেলার যোগ করুন'}</button>

      {showAdd && (
        <div style={{ background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: '12px', padding: '12px' }}>
          <p style={{ fontSize: '12px', color: '#6b7280', margin: '0 0 8px 0' }}>ইমেইলে আগে থেকে অ্যাকাউন্ট থাকলে (যেমন সে এডিটর বা রাইডার) সেটার সাথেই সেলার ভূমিকা যুক্ত হবে, পাসওয়ার্ড খালি রাখুন।</p>
          {fields.map(([k, ph, t]) => (
            <input key={k} type={t} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} placeholder={ph} style={inp} />
          ))}
          <select value={f.branchId} onChange={e => setF({ ...f, branchId: e.target.value })} style={{ ...inp, background: 'white' }}>
            <option value="">-- শাখা বাছাই করুন * --</option>
            {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button onClick={addSeller} disabled={adding} style={{ ...btn('#16a34a'), width: '100%', padding: '10px', fontSize: '13px', opacity: adding ? 0.5 : 1 }}>{adding ? 'অপেক্ষা করুন...' : '✅ যোগ করুন'}</button>
        </div>
      )}

      {sellers.length === 0 && <p style={{ textAlign: 'center', color: '#9ca3af', padding: '24px 0' }}>কোনো সেলার নেই</p>}

      {sellers.map((s) => {
        const p = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles
        const name = p?.full_name || '(নাম নেই)'
        const status = s.is_blocked ? 'blocked' : s.is_approved ? 'active' : 'pending'
        const branch = branches.find(b => b.id === s.branch_id)
        return (
          <div key={s.id} style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '12px', opacity: busy === s.id ? 0.5 : 1 }}>
            <p style={{ fontWeight: 'bold', fontSize: '14px', color: '#111', margin: '0 0 2px 0' }}>🏪 {s.shop_name}</p>
            <p style={{ fontSize: '12px', color: '#555', margin: '2px 0' }}>👤 {name}{p?.phone ? ` · 📱 ${p.phone}` : ''}</p>
            {s.email && <p style={{ fontSize: '12px', color: '#555', margin: '2px 0' }}>✉️ {s.email}</p>}
            {s.address && <p style={{ fontSize: '12px', color: '#555', margin: '2px 0' }}>🏠 {s.address}</p>}
            <p style={{ fontSize: '12px', color: '#555', margin: '2px 0' }}>📍 শাখা: {branch?.name || s.branch_id}{s.bkash_number ? ` · bKash: ${s.bkash_number}` : ''}</p>
            <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '20px', display: 'inline-block', marginTop: '4px', background: status === 'active' ? '#dcfce7' : status === 'blocked' ? '#fee2e2' : '#fef9c3', color: status === 'active' ? '#15803d' : status === 'blocked' ? '#dc2626' : '#a16207' }}>
              {status === 'active' ? '✅ চালু' : status === 'blocked' ? '⛔ ব্লক করা' : '⏳ অনুমোদনের অপেক্ষায়'}
            </span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
              {status === 'pending' && <button onClick={() => act('approve', s.id)} style={btn('#16a34a')}>✅ অনুমোদন</button>}
              {status === 'active' && <button onClick={() => resetPassword(s, name)} style={btn('#2563eb')}>🔑 পাসওয়ার্ড বদলান</button>}
              {status === 'active' && <button onClick={() => { if (confirm(`${s.shop_name}-কে ব্লক করবেন? সে সেলার প্যানেলে ঢুকতে পারবে না, কাস্টমার হিসেবে কেনাকাটা করতে পারবে।`)) act('block', s.id) }} style={btn('#f97316')}>⛔ ব্লক</button>}
              {status === 'blocked' && <button onClick={() => act('unblock', s.id)} style={btn('#16a34a')}>✅ আবার চালু</button>}
              <button onClick={() => { if (confirm(`${s.shop_name}-কে সেলার থেকে সরাবেন? এটা ফেরানো যাবে না।`)) act('delete', s.id) }} style={btn('#ef4444')}>🗑️ সরান</button>
            </div>
          </div>
        )
      })}
    </div>
  )
}