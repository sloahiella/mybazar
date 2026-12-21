'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import CustomerAuth from './CustomerAuth'

const Auth: any = CustomerAuth
const PINK = '#db2777'
const lock = <span title="Cannot be changed" style={{ marginLeft: '6px', fontSize: '11px' }}>🔒</span>

// ডানের ছোট ড্রয়ার-প্যানেল: ← মেনুতে ফেরায়, বাইরে চাপলে বন্ধ
function Shell({ title, onBack, onClose, children }: { title: string; onBack: () => void; onClose: () => void; children: any }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100000, display: 'flex', justifyContent: 'flex-end', background: 'rgba(0,0,0,0.45)' }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{ background: '#fdf2f8', width: '100%', maxWidth: '380px', height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '-4px 0 24px rgba(0,0,0,0.2)' }}>
        <div style={{ background: PINK, color: 'white', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '12px', height: '56px', flexShrink: 0 }}>
          <button onClick={onBack} aria-label="Back" style={{ background: 'none', border: 'none', color: 'white', fontSize: '20px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
          <h2 style={{ fontSize: '17px', fontWeight: 'bold', margin: 0 }}>{title}</h2>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>{children}</div>
      </div>
    </div>
  )
}

function Card({ title, children }: { title: string; children: any }) {
  return (
    <div style={{ background: 'white', borderRadius: '12px', padding: '12px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
      <h3 style={{ fontWeight: 'bold', color: '#374151', margin: '0 0 8px 0', fontSize: '14px' }}>{title}</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>{children}</div>
    </div>
  )
}

function Row({ label, value, locked = true }: { label: string; value: any; locked?: boolean }) {
  return (
    <div>
      <div style={{ fontSize: '11px', color: '#6b7280', fontWeight: 500 }}>{label}{locked && lock}</div>
      <div style={{ fontSize: '13px', color: '#111827', padding: '4px 0', borderBottom: '1px solid #f3f4f6', wordBreak: 'break-word' }}>{value || '—'}</div>
    </div>
  )
}

function CustomerProfile({ onBack, onClose }: { onBack: () => void; onClose: () => void }) {
  const [c, setC] = useState<any>(null)
  const [address, setAddress] = useState('')
  const [vehicle, setVehicle] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const token = localStorage.getItem('customer_token')
    if (!token) { setMsg('Please log in to view your profile.'); setLoading(false); return }
    fetch('/api/customer/me', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
      .then(r => r.json())
      .then(d => {
        if (d.ok) { setC(d.customer); setAddress(d.customer.address || ''); setVehicle(d.customer.vehicle_number || '') }
        else setMsg(d.message || 'Could not load your details')
      })
      .catch(() => setMsg('Network problem, please try again'))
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
        localStorage.setItem('customer_address', d.customer.address || '')
        localStorage.setItem('customer_vehicle', d.customer.vehicle_number || '')
        setMsg('✅ সেভ হয়েছে')
      } else setMsg('⚠️ ' + (d.message || 'Could not save'))
    } catch (e) { setMsg('⚠️ Network problem, please try again') }
    setSaving(false)
  }

  const inp: any = { border: '2px solid #fbcfe8', borderRadius: '8px', padding: '7px 10px', width: '100%', fontSize: '13px', boxSizing: 'border-box', outline: 'none', color: '#1f2937', background: 'white' }
  const lbl: any = { fontSize: '11px', color: '#6b7280', fontWeight: 500 }

  return (
    <Shell title="My Profile" onBack={onBack} onClose={onClose}>
      {loading && <p style={{ textAlign: 'center', color: '#9ca3af', fontSize: '13px' }}>Loading...</p>}
      {!loading && !c && <p style={{ textAlign: 'center', color: '#dc2626', fontSize: '13px' }}>{msg}</p>}
      {c && (
        <>
          <Card title="Account Info">
            <Row label="Name" value={c.name} />
            <Row label="Phone" value={c.phone} />
            <Row label="Email" value={c.email} />
            <Row label="District" value={c.district} />
            <Row label="Upazila" value={c.upazila} />
          </Card>
          <Card title="Address">
            <div>
              <label style={lbl}>বিস্তারিত ঠিকানা *</label>
              <textarea value={address} onChange={e => setAddress(e.target.value)} rows={2} placeholder="গ্রাম/মহল্লা, বাড়ির নাম/নম্বর" style={{ ...inp, resize: 'none' }} />
            </div>
            <div>
              <label style={lbl}>গাড়ির নম্বর (লালমোহনের জন্য)</label>
              <input value={vehicle} onChange={e => setVehicle(e.target.value)} placeholder="যেমন: 2" autoComplete="off" style={inp} />
            </div>
            <button onClick={save} disabled={saving} style={{ background: PINK, color: 'white', border: 'none', borderRadius: '10px', padding: '10px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer', opacity: saving ? 0.5 : 1 }}>
              {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
            </button>
            {msg && <p style={{ margin: 0, fontSize: '12px', color: msg.startsWith('✅') ? '#15803d' : '#dc2626' }}>{msg}</p>}
          </Card>
          <p style={{ fontSize: '11px', color: '#6b7280', textAlign: 'center', margin: 0 }}>🔒 চিহ্নিত তথ্য এখানে বদলানো যায় না। বদলাতে চাইলে আমাদের জানান।</p>
        </>
      )}
    </Shell>
  )
}

function StaffProfile({ onBack, onClose }: { onBack: () => void; onClose: () => void }) {
  const [d, setD] = useState<any>(null)
  const [msg, setMsg] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) { setMsg('Please log in as staff to view your profile.'); setLoading(false); return }
      try {
        const res = await fetch('/api/staff/me', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } })
        const j = await res.json()
        if (j.ok) setD(j); else setMsg(j.message || 'Could not load your details')
      } catch (e) { setMsg('Network problem, please try again') }
      setLoading(false)
    })()
  }, [])

  const status = (blocked: boolean, approved = true) => blocked ? '⛔ Blocked' : approved ? '✅ Active' : '⏳ Pending approval'

  return (
    <Shell title="Staff Profile" onBack={onBack} onClose={onClose}>
      {loading && <p style={{ textAlign: 'center', color: '#9ca3af', fontSize: '13px' }}>Loading...</p>}
      {!loading && !d && <p style={{ textAlign: 'center', color: '#dc2626', fontSize: '13px' }}>{msg}</p>}
      {d && (
        <>
          <Card title="Login Info">
            <Row label="Email" value={d.email} />
            <div style={{ fontSize: '12px' }}><a href="/forgot-password" style={{ color: PINK }}>Forgot your password? Reset it</a></div>
          </Card>
          {d.isAdmin && <Card title="👑 Admin"><Row label="Role" value="Admin" /></Card>}
          {d.riders.map((r: any, i: number) => (
            <Card key={'r' + i} title="🏍️ Rider">
              <Row label="Name" value={r.name} /><Row label="Phone" value={r.phone} /><Row label="Address" value={r.address} />
              <Row label="Vehicle number" value={r.vehicle_number} /><Row label="Status" value={status(r.is_blocked, r.is_approved)} />
            </Card>
          ))}
          {d.editors.map((e: any, i: number) => (
            <Card key={'e' + i} title="✏️ Editor">
              <Row label="Name" value={e.name} /><Row label="Phone" value={e.phone} /><Row label="Address" value={e.address} />
              <Row label="Assigned page" value={e.page_name} /><Row label="Status" value={status(e.is_blocked)} />
            </Card>
          ))}
          {d.seller && (
            <Card title="🏪 Seller">
              <Row label="Shop name" value={d.seller.shop_name} /><Row label="Name" value={d.seller.name} /><Row label="Phone" value={d.seller.phone} />
              <Row label="Address" value={d.seller.address} /><Row label="Branch" value={d.seller.branch_name} /><Row label="bKash" value={d.seller.bkash_number} />
              <Row label="Status" value={status(d.seller.is_blocked, d.seller.is_approved)} />
            </Card>
          )}
          <p style={{ fontSize: '11px', color: '#6b7280', textAlign: 'center', margin: 0 }}>🔒 Ask the admin to change your details.</p>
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
    const c = () => setOpen('login')
    window.addEventListener('open-profile', a)
    window.addEventListener('open-staff-profile', b)
    window.addEventListener('open-login', c)
    return () => {
      window.removeEventListener('open-profile', a)
      window.removeEventListener('open-staff-profile', b)
      window.removeEventListener('open-login', c)
    }
  }, [])

  // ← চাপলে প্যানেল বন্ধ হয়ে মেনু-ড্রয়ার আবার খোলে (Header-এ ২ঘ ধাপ বসালে)
  const backToMenu = () => { setOpen(''); window.dispatchEvent(new Event('open-menu')) }

  if (open === 'customer') return <CustomerProfile onBack={backToMenu} onClose={() => setOpen('')} />
   if (open === 'login') return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 10000, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px' }}>
      <style>{`
        .auth-modal-body > * { min-height: 0 !important; height: auto !important; margin: 0 !important; }
      `}</style>
      <div style={{ position: 'relative', width: '100%', maxWidth: '420px', maxHeight: '92vh', overflowY: 'auto', overflowX: 'hidden', borderRadius: '16px', background: '#fdf2f8', boxShadow: '0 10px 40px rgba(0,0,0,0.3)' }}>
        <button onClick={() => setOpen('')} aria-label="Close" style={{ position: 'absolute', top: '8px', right: '8px', zIndex: 5, background: 'white', border: 'none', borderRadius: '50%', width: '32px', height: '32px', cursor: 'pointer', fontWeight: 'bold', boxShadow: '0 1px 4px rgba(0,0,0,0.2)' }}>✕</button>
        <div className="auth-modal-body">
          <Auth onSuccess={() => setOpen('')} />
        </div>
      </div>
    </div>
  )
  if (open === 'staff') return <StaffProfile onBack={backToMenu} onClose={() => setOpen('')} />
  return null
}label: 'My Profile'