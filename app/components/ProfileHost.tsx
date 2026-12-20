'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import CustomerAuth from './CustomerAuth'
const Auth: any = CustomerAuth
const PINK = '#db2777'
const lock = <span title="এটা বদলানো যায় না" style={{ marginLeft: '6px', fontSize: '11px' }}>🔒</span>

function Shell({ title, onClose, children }: { title: string; onClose: () => void; children: any }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100000, background: '#fdf2f8', overflowY: 'auto' }}>
      <div style={{ background: PINK, color: 'white', padding: '16px', display: 'flex', alignItems: 'center', gap: '12px', position: 'sticky', top: 0 }}>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'white', fontSize: '20px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
        <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: 0 }}>{title}</h2>
      </div>
      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', maxWidth: '560px', margin: '0 auto' }}>{children}</div>
    </div>
  )
}

function Card({ title, children }: { title: string; children: any }) {
  return (
    <div style={{ background: 'white', borderRadius: '16px', padding: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
      <h3 style={{ fontWeight: 'bold', color: '#374151', margin: '0 0 12px 0', fontSize: '15px' }}>{title}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>{children}</div>
    </div>
  )
}

function Row({ label, value, locked = true }: { label: string; value: any; locked?: boolean }) {
  return (
    <div>
      <div style={{ fontSize: '12px', color: '#6b7280', fontWeight: 500 }}>{label}{locked && lock}</div>
      <div style={{ fontSize: '14px', color: '#111827', padding: '6px 0', borderBottom: '1px solid #f3f4f6', wordBreak: 'break-word' }}>{value || '—'}</div>
    </div>
  )
}

function CustomerProfile({ onClose }: { onClose: () => void }) {
  const [c, setC] = useState<any>(null)
  const [address, setAddress] = useState('')
  const [vehicle, setVehicle] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('customer_token')
    if (!token) { setMsg('প্রোফাইল দেখতে আগে লগইন করুন।'); setLoading(false); return }
    fetch('/api/customer/me', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
      .then(r => r.json())
      .then(d => {
        if (d.ok) { setC(d.customer); setAddress(d.customer.address || ''); setVehicle(d.customer.vehicle_number || '') }
        else setMsg(d.message || 'তথ্য আনা যায়নি')
      })
      .catch(() => setMsg('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন'))
      .finally(() => setLoading(false))
  }, [])

  async function save() {
    const token = localStorage.getItem('customer_token')
    if (!token || saving) return
    setSaving(true); setMsg('')
    try {
      const res = await fetch('/api/customer/update', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, address, vehicle_number: vehicle }),
      })
      const d = await res.json()
      if (d.ok) {
        setC(d.customer); setAddress(d.customer.address || ''); setVehicle(d.customer.vehicle_number || '')
        // অর্ডার ফর্ম আর পুরনো কোডের জন্য ব্রাউজারেও জমা
        localStorage.setItem('customer_address', d.customer.address || '')
        localStorage.setItem('customer_vehicle', d.customer.vehicle_number || '')
        setMsg('✅ সেভ হয়েছে')
      } else setMsg('⚠️ ' + (d.message || 'সেভ করা যায়নি'))
    } catch (e) { setMsg('⚠️ নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন') }
    setSaving(false)
  }

  const inp: any = { border: '2px solid #fbcfe8', borderRadius: '10px', padding: '8px 12px', width: '100%', fontSize: '14px', boxSizing: 'border-box', outline: 'none', color: '#1f2937', background: 'white' }

  return (
    <Shell title="👤 আমার প্রোফাইল" onClose={onClose}>
      {loading && <p style={{ textAlign: 'center', color: '#9ca3af' }}>লোড হচ্ছে...</p>}
      {!loading && !c && <p style={{ textAlign: 'center', color: '#dc2626' }}>{msg}</p>}
      {c && (
        <>
          <Card title="Account তথ্য">
            <Row label="নাম" value={c.name} />
            <Row label="ফোন নম্বর" value={c.phone} />
            <Row label="ইমেইল" value={c.email} />
            <Row label="জেলা" value={c.district} />
            <Row label="উপজেলা" value={c.upazila} />
          </Card>
          <Card title="আমার ঠিকানা">
            <div>
              <label style={{ fontSize: '12px', color: '#6b7280', fontWeight: 500 }}>বিস্তারিত ঠিকানা *</label>
              <textarea value={address} onChange={e => setAddress(e.target.value)} rows={3} placeholder="গ্রাম/মহল্লা, বাড়ির নাম/নম্বর" style={{ ...inp, resize: 'none' }} />
            </div>
            <div>
              <label style={{ fontSize: '12px', color: '#6b7280', fontWeight: 500 }}>গাড়ির নম্বর (লালমোহনের জন্য)</label>
              <input value={vehicle} onChange={e => setVehicle(e.target.value)} placeholder="যেমন: 2" autoComplete="off" style={inp} />
            </div>
            <button onClick={save} disabled={saving} style={{ background: PINK, color: 'white', border: 'none', borderRadius: '12px', padding: '12px', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer', opacity: saving ? 0.5 : 1 }}>
              {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
            </button>
            {msg && <p style={{ margin: 0, fontSize: '13px', color: msg.startsWith('✅') ? '#15803d' : '#dc2626' }}>{msg}</p>}
          </Card>
          <p style={{ fontSize: '12px', color: '#6b7280', textAlign: 'center', margin: 0 }}>🔒 চিহ্নিত তথ্য বদলাতে চাইলে আমাদের জানান।</p>
        </>
      )}
    </Shell>
  )
}

function StaffProfile({ onClose }: { onClose: () => void }) {
  const [d, setD] = useState<any>(null)
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) { setMsg('প্রোফাইল দেখতে আগে স্টাফ হিসেবে লগইন করুন।'); setLoading(false); return }
      try {
        const res = await fetch('/api/staff/me', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } })
        const j = await res.json()
        if (j.ok) setD(j); else setMsg(j.message || 'তথ্য আনা যায়নি')
      } catch (e) { setMsg('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন') }
      setLoading(false)
    })()
  }, [])

  const status = (blocked: boolean, approved = true) => blocked ? '⛔ ব্লক করা' : approved ? '✅ চালু' : '⏳ অনুমোদনের অপেক্ষায়'

  return (
    <Shell title="👤 আমার প্রোফাইল" onClose={onClose}>
      {loading && <p style={{ textAlign: 'center', color: '#9ca3af' }}>লোড হচ্ছে...</p>}
      {!loading && !d && <p style={{ textAlign: 'center', color: '#dc2626' }}>{msg}</p>}
      {d && (
        <>
          <Card title="লগইন তথ্য">
            <Row label="ইমেইল" value={d.email} />
            <div style={{ fontSize: '13px' }}><a href="/forgot-password" style={{ color: PINK }}>পাসওয়ার্ড ভুলে গেছেন? বদলান</a></div>
          </Card>
          {d.isAdmin && <Card title="👑 অ্যাডমিন"><Row label="ভূমিকা" value="অ্যাডমিন" /></Card>}
          {d.riders.map((r: any, i: number) => (
            <Card key={'r' + i} title="🏍️ রাইডার">
              <Row label="নাম" value={r.name} /><Row label="ফোন" value={r.phone} /><Row label="ঠিকানা" value={r.address} />
              <Row label="গাড়ির নম্বর" value={r.vehicle_number} /><Row label="অবস্থা" value={status(r.is_blocked, r.is_approved)} />
            </Card>
          ))}
          {d.editors.map((e: any, i: number) => (
            <Card key={'e' + i} title="✏️ এডিটর">
              <Row label="নাম" value={e.name} /><Row label="ফোন" value={e.phone} /><Row label="ঠিকানা" value={e.address} />
              <Row label="নির্ধারিত পেজ" value={e.page_name} /><Row label="অবস্থা" value={status(e.is_blocked)} />
            </Card>
          ))}
          {d.seller && (
            <Card title="🏪 সেলার">
              <Row label="দোকানের নাম" value={d.seller.shop_name} /><Row label="নাম" value={d.seller.name} /><Row label="ফোন" value={d.seller.phone} />
              <Row label="ঠিকানা" value={d.seller.address} /><Row label="শাখা" value={d.seller.branch_name} /><Row label="বিকাশ" value={d.seller.bkash_number} />
              <Row label="অবস্থা" value={status(d.seller.is_blocked, d.seller.is_approved)} />
            </Card>
          )}
          <p style={{ fontSize: '12px', color: '#6b7280', textAlign: 'center', margin: 0 }}>🔒 তথ্য বদলাতে অ্যাডমিনকে জানান।</p>
        </>
      )}
    </Shell>
  )
}

export default function ProfileHost() {
 const [open, setOpen] = useState<'' | 'customer' | 'staff' | 'login'>('')

  useEffect(() => {
    const a = () => {
        if (!localStorage.getItem('customer_token')) {
        const r = localStorage.getItem('role')
        if (r === 'admin' || r === 'editor' || r === 'rider' || r === 'seller') { setOpen('staff'); return }
        setOpen('login'); return
      }
      setOpen('customer')
    }
    const b = () => setOpen('staff')
    window.addEventListener('open-profile', a)
    window.addEventListener('open-staff-profile', b)
    const c = () => setOpen('login')
window.addEventListener('open-login', c)
 return () => { window.removeEventListener('open-profile', a); window.removeEventListener('open-staff-profile', b); window.removeEventListener('open-login', c) }
  }, [])

 if (open === 'customer') return <CustomerProfile onClose={() => setOpen('')} />
  if (open === 'login') return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
      <div style={{ background: 'white', borderRadius: '16px', width: '100%', maxWidth: '420px', maxHeight: '90vh', overflowY: 'auto', position: 'relative', padding: '16px' }}>
        <button onClick={() => setOpen('')} style={{ position: 'sticky', top: 0, float: 'right', background: '#f3f4f6', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontWeight: 'bold' }}>✕</button>
        <Auth onSuccess={() => setOpen('')} />
      </div>
    </div>
  )
  if (open === 'staff') return <StaffProfile onClose={() => setOpen('')} />
  return null
}