'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://jthdtmqrapnfmmmeuqsw.supabase.co',
  'sb_publishable_Eoh22VBAPMLBFnhyXMkq6Q_LqIbOw6J'
)

const LOGO_URL = 'https://i.ibb.co.com/Y7kNKLtt/Chat-GPT-Image-Aug-28-2026-10-19-19-PM.png'
const PINK = '#be185d' 

export default function Header({ cartCount = 0, onCartClick, onMenuClick, role, onAdminClick, onSettingsClick, sellerUser, onSellerClick, onOrdersClick, hideHeader = false, notificationCount = 0 }: {
  cartCount?: number
  onCartClick?: () => void
  onMenuClick?: () => void
  role?: string | null
  onAdminClick?: () => void
  onSettingsClick?: () => void
  sellerUser?: any
  onSellerClick?: () => void
  onOrdersClick?: () => void
  hideHeader?: boolean
  notificationCount?: number
}) {
  const [showProfile, setShowProfile] = useState(false)
  const [customerName, setCustomerName] = useState<string | null>(null)
  const [customerPhone, setCustomerPhone] = useState<string | null>(null)
  const [customerAvatar, setCustomerAvatar] = useState<string | null>(null)
    const [isMobile, setIsMobile] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [installPrompt, setInstallPrompt] = useState<any>(null)
  const [showInstallBtn, setShowInstallBtn] = useState(false)
  // মোবাইল স্ক্রিন ট্র্যাক করার হুক
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])
  // 👑 PWA Install prompt ধরে রাখার হুক
    useEffect(() => {
    function pick() {
      const p = (window as any).__installPrompt
      if (p) { setInstallPrompt(p); setShowInstallBtn(true) }
    }
    pick()
    window.addEventListener('installPromptReady', pick)
    return () => window.removeEventListener('installPromptReady', pick)
  }, [])

  async function handleInstallClick() {
    if (!installPrompt) return
    installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
       if (outcome === 'accepted') setShowInstallBtn(false)
    ;(window as any).__installPrompt = null
    setInstallPrompt(null)
  }

  // স্ক্রল ট্র্যাক করার হুক - হিরো ব্যানারের সার্চ বক্স আড়ালে গেলেই হেডার সার্চ দেখাবে
  useEffect(() => {
    const target = document.getElementById('heroSearchInput')
    if (!target) {
      // হিরো সার্চ বক্স খুঁজে না পেলে (যেমন হোম পেজে), ফলব্যাক হিসেবে scroll ব্যবহার করবে
      const handleScroll = () => setScrolled(window.scrollY > 150)
      handleScroll()
      window.addEventListener('scroll', handleScroll)
      return () => window.removeEventListener('scroll', handleScroll)
    }
    const observer = new IntersectionObserver(
      ([entry]) => setScrolled(!entry.isIntersecting),
      { threshold: 0 }
    )
    observer.observe(target)
    return () => observer.disconnect()
  })

  useEffect(() => {
    function updateCustomer() {
      setCustomerName(localStorage.getItem('customer_name'))
      setCustomerPhone(localStorage.getItem('customer_phone'))
      setCustomerAvatar(localStorage.getItem('customer_avatar'))
    }
    updateCustomer()
    window.addEventListener('storage', updateCustomer)
    window.addEventListener('customerLoggedIn', updateCustomer)
    return () => {
      window.removeEventListener('storage', updateCustomer)
      window.removeEventListener('customerLoggedIn', updateCustomer)
    }
  }, [])

  async function handleLogout() {
    await supabase.auth.signOut()
    localStorage.removeItem('customer_phone')
    localStorage.removeItem('customer_token');
    localStorage.removeItem('customer_name')
    localStorage.removeItem('customer_district')
    localStorage.removeItem('customer_upazila')
    setShowProfile(false)
    window.location.reload()
  }

  if (hideHeader) return null;

  return (
   <>
    <div style={{ background: PINK, color: 'white', padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '60px', position: 'sticky', top: 0, zIndex: 50, boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>

{/* বাম দিক (মেনু ও লোগো) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        {!isMobile && (
          <button onClick={onMenuClick} style={{ background: 'none', border: 'none', color: 'white', fontSize: '22px', cursor: 'pointer', padding: '4px' }}>☰</button>
        )}
       <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
         <img src={LOGO_URL} alt="লোগো" style={{ height: '48px', width: 'auto', borderRadius: '6px' }} />
          {/* ✅ মোবাইলে লোগোর ঠিক ডান পাশে বাটন (কাস্টমার ভিউ) */}
         
        </div>
      </div>

      {/* মাঝখানে সার্চ বক্স - স্ক্রল করে হিরো সার্চ আড়ালে গেলে তখনই দেখাবে */}
      {!isMobile && scrolled && (
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', maxWidth: '480px', margin: '0 16px', background: 'white', borderRadius: '30px', overflow: 'hidden', padding: '3px' }}>
          <span style={{ paddingLeft: '12px', fontSize: '14px', color: '#9ca3af' }}>🔍</span>
          <input
            type="text"
            id="headerSearchInput"
            placeholder="Search products..."
            onChange={e => {
              window.dispatchEvent(new CustomEvent('heroSearch', { detail: e.currentTarget.value }));
            }}
            style={{ flex: 1, border: 'none', outline: 'none', padding: '8px 10px', fontSize: '13px', color: '#1f2937', background: 'transparent' }}
          />
          <button
            onClick={() => {
              const input = document.getElementById('headerSearchInput') as HTMLInputElement;
              window.dispatchEvent(new CustomEvent('heroSearch', { detail: input?.value || '' }));
            }}
            style={{ background: PINK, color: 'white', border: 'none', padding: '8px 18px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', whiteSpace: 'nowrap', borderRadius: '24px' }}
          >
            Search
          </button>
        </div>
      )}

           {/* ডান দিক (প্রোফাইল, কার্ট ও অন্যান্য বাটন) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>

        {showInstallBtn && (
          <button onClick={handleInstallClick} style={{ background: 'white', color: PINK, border: 'none', fontSize: (role || sellerUser) ? '10px' : '11px', fontWeight: 'bold', padding: (role || sellerUser) ? '4px 8px' : '6px 12px', borderRadius: '20px', whiteSpace: 'nowrap', cursor: 'pointer' }}>
            📲 {(role || sellerUser) ? 'APP' : 'Install App'}
          </button>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>

        {sellerUser && (
          <button onClick={onSellerClick} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
            <span style={{ fontSize: '20px' }}>🏪</span>
            <span style={{ fontSize: '10px' }}>Seller</span>
          </button>
        )}

          {(role === 'admin' || role === 'editor' || role === 'rider') && (
          <button onClick={onAdminClick} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', position: 'relative' }}>
            <span style={{ fontSize: '20px' }}>{role === 'admin' ? '👑' : role === 'editor' ? '📋' : '🏍️'}</span>
            {notificationCount > 0 && (
              <span style={{ position: 'absolute', top: '2px', right: '2px', background: '#ef4444', color: 'white', fontSize: '10px', minWidth: '16px', height: '16px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', padding: '0 3px' }}>{notificationCount}</span>
            )}
            <span style={{ fontSize: '10px' }}>{role === 'admin' ? 'Admin' : role === 'editor' ? 'Editor' : 'Rider'}</span>
          </button>
        )}

        {role === 'admin' && (
          <button onClick={onSettingsClick} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
            <span style={{ fontSize: '20px' }}>⚙️</span>
            <span style={{ fontSize: '10px' }}>Settings</span>
          </button>
        )}

       <button onClick={() => setShowProfile(!showProfile)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '8px', display: isMobile ? 'none' : 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
          <div style={{ width: '28px', height: '28px', borderRadius: '50%', overflow: 'hidden', background: customerName ? '#fbbf24' : 'rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: customerName ? '14px' : '18px', fontWeight: 'bold', color: customerName ? '#111' : 'white' }}>
            {customerAvatar ? <img src={customerAvatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : customerName ? customerName[0].toUpperCase() : '👤'}
          </div>
          <span style={{ fontSize: '10px' }}>{customerName ? customerName.split(' ')[0] : 'Profile'}</span>
        </button>

        <button style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '8px', display: isMobile ? 'none' : 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
          <span style={{ fontSize: '20px' }}>♡</span>
          <span style={{ fontSize: '10px' }}>Wishlist</span>
        </button>

      <div style={{ position: 'relative', display: isMobile ? 'none' : 'block' }}>
        {isMobile && showProfile && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 999, display: 'flex', justifyContent: 'flex-end' }}>
              <div style={{ background: 'white', width: '280px', height: '100%', overflowY: 'auto', boxShadow: '-4px 0 20px rgba(0,0,0,0.15)' }}>
                {customerPhone ? (
                  <>
                    <div style={{ background: PINK, padding: '0 12px', height: '56px', display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      <button onClick={() => setShowProfile(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '20px', cursor: 'pointer', padding: 0, lineHeight: 1 }}>←</button>
                      <div style={{ width: '34px', height: '34px', borderRadius: '50%', overflow: 'hidden', background: '#fbbf24', flexShrink: 0 }}>
                        {customerAvatar ? <img src={customerAvatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '15px', fontWeight: 'bold', color: '#111' }}>{customerName?.[0]?.toUpperCase()}</div>}
                      </div>
                      <div style={{ minWidth: 0, lineHeight: 1.25 }}>
                        <p style={{ fontWeight: 'bold', color: 'white', margin: 0, fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{customerName}</p>
                        <p style={{ color: 'rgba(255,255,255,0.85)', margin: 0, fontSize: '11px' }}>{customerPhone}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      {[
                        { icon: '👤', label: 'My Profile', onClick: () => { setShowProfile(false); window.dispatchEvent(new Event('open-profile')) } },
                        ...((role === 'admin' || role === 'editor' || role === 'rider' || sellerUser) ? [{ icon: '🛡️', label: 'স্টাফ প্রোফাইল', hideOnMobile: false, onClick: () => { setShowProfile(false); window.dispatchEvent(new Event('open-staff-profile')) } }] : []),
                        { icon: '❤️', label: 'My Wishlist', hideOnMobile: true, onClick: () => setShowProfile(false) },
                      ].filter((item: any) => !(isMobile && item.hideOnMobile)).map((item: any, i: number) => (
                        <button key={i} onClick={item.onClick} style={{ width: '100%', padding: '14px 16px', background: 'none', border: 'none', borderBottom: '1px solid #f3f4f6', textAlign: 'left', cursor: 'pointer', fontSize: '14px', color: '#1f2937', display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontSize: '18px' }}>{item.icon}</span>
                          {item.label}
                        </button>
                      ))}
                      <button onClick={handleLogout} style={{ width: '100%', padding: '14px 16px', background: 'none', border: 'none', borderTop: '1px solid #e5e7eb', textAlign: 'left', cursor: 'pointer', fontSize: '14px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                        <span style={{ fontSize: '18px' }}>🚪</span>
                       Logout
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ padding: '32px 16px', textAlign: 'center' }}>
                    <div style={{ fontSize: '48px', marginBottom: '16px' }}>👤</div>
                    <p style={{ fontSize: '16px', color: '#374151', marginBottom: '16px' }}>লগইন করুন</p>
                    <button onClick={() => { setShowProfile(false); if (typeof window !== 'undefined' && localStorage.getItem('customer_token')) { window.dispatchEvent(new Event('open-profile')); } else { onCartClick && onCartClick(); } }} style={{ background: PINK, color: 'white', border: 'none', borderRadius: '12px', padding: '12px 24px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}>
                      🔑 লগইন করুন
                    </button>
                  </div>
                )}
              </div>
              <div onClick={() => setShowProfile(false)} style={{ position: 'fixed', inset: 0, zIndex: -1 }} />
            </div>
          )}
         <button onClick={() => { setShowProfile(false); onCartClick && onCartClick(); }} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', position: 'relative' }}>
            <span style={{ fontSize: '20px' }}>🛒</span>
            {cartCount > 0 && (
              <span style={{ position: 'absolute', top: '2px', right: '2px', background: '#fbbf24', color: '#111', fontSize: '10px', width: '16px', height: '16px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>{cartCount}</span>
            )}
            <span style={{ fontSize: '10px' }}>Cart</span>
          </button>

          {/* Sidebar Drawer */}
          {showProfile && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 999, display: 'flex', justifyContent: 'flex-end' }}>
              <div style={{ background: 'white', width: '280px', height: '100%', overflowY: 'auto', boxShadow: '-4px 0 20px rgba(0,0,0,0.15)' }}>
                {customerPhone ? (
                  <>
                   <div style={{ background: PINK, padding: '0 12px', height: '56px', display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      <button onClick={() => setShowProfile(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '20px', cursor: 'pointer', padding: 0, lineHeight: 1 }}>←</button>
                      <div style={{ width: '34px', height: '34px', borderRadius: '50%', overflow: 'hidden', background: '#fbbf24', flexShrink: 0 }}>
                        {customerAvatar ? <img src={customerAvatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '15px', fontWeight: 'bold', color: '#111' }}>{customerName?.[0]?.toUpperCase()}</div>}
                      </div>
                      <div style={{ minWidth: 0, lineHeight: 1.25 }}>
                        <p style={{ fontWeight: 'bold', color: 'white', margin: 0, fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{customerName}</p>
                        <p style={{ color: 'rgba(255,255,255,0.85)', margin: 0, fontSize: '11px' }}>{customerPhone}</p>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      {[
                       { icon: '👤', label: 'My Profile', onClick: () => { setShowProfile(false); window.dispatchEvent(new Event('open-profile')) } }, ...((role === 'admin' || role === 'editor' || role === 'rider' || sellerUser) ? [{ icon: '🛡️', label: 'Staff Profile', hideOnMobile: false, onClick: () => { setShowProfile(false); window.dispatchEvent(new Event('open-staff-profile')) } }] : []),
                     { icon: '❤️', label: 'My Wishlist', hideOnMobile: true, onClick: () => setShowProfile(false) },
                      ].map((item, i) => (
                        <button key={i} onClick={item.onClick} style={{ width: '100%', padding: '14px 16px', background: 'none', border: 'none', borderBottom: '1px solid #f3f4f6', textAlign: 'left', cursor: 'pointer', fontSize: '14px', color: '#1f2937', display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <span style={{ fontSize: '18px' }}>{item.icon}</span>
                          {item.label}
                        </button>
                      ))}
                      <button onClick={handleLogout} style={{ width: '100%', padding: '14px 16px', background: 'none', border: 'none', borderTop: '1px solid #e5e7eb', textAlign: 'left', cursor: 'pointer', fontSize: '14px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                        <span style={{ fontSize: '18px' }}>🚪</span>
                        Logout
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ padding: '32px 16px', textAlign: 'center' }}>
                    <div style={{ fontSize: '48px', marginBottom: '16px' }}>👤</div>
                    <p style={{ fontSize: '16px', color: '#374151', marginBottom: '16px' }}>লগইন করুন</p>
                   <button onClick={() => { setShowProfile(false); if (typeof window !== 'undefined') { window.dispatchEvent(new Event(localStorage.getItem('customer_token') ? 'open-profile' : 'open-login')); } }} style={{ background: PINK, color: 'white', border: 'none', borderRadius: '12px', padding: '12px 24px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}>
                      🔑 লগইন করুন
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

    {showProfile && <div onClick={() => setShowProfile(false)} style={{ position: 'fixed', inset: 0, zIndex: 998 }} />}
          </div>
      </div>
  
    {/* Mobile + Desktop Sidebar */}
    {showProfile && (
      <div style={{ position: 'fixed', inset: 0, zIndex: 999, display: 'flex', justifyContent: 'flex-end' }}>
        <div style={{ background: 'white', width: '280px', height: '100%', overflowY: 'auto', boxShadow: '-4px 0 20px rgba(0,0,0,0.15)' }}>
          {customerPhone ? (
            <>
              <div style={{ background: PINK, padding: '0 12px', height: '56px', display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                <button onClick={() => setShowProfile(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '20px', cursor: 'pointer', padding: 0, lineHeight: 1 }}>←</button>
                <div style={{ width: '34px', height: '34px', borderRadius: '50%', overflow: 'hidden', background: '#fbbf24', flexShrink: 0 }}>
                  {customerAvatar ? <img src={customerAvatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '15px', fontWeight: 'bold', color: '#111' }}>{customerName?.[0]?.toUpperCase()}</div>}
                </div>
                <div style={{ minWidth: 0, lineHeight: 1.25 }}>
                  <p style={{ fontWeight: 'bold', color: 'white', margin: 0, fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{customerName}</p>
                  <p style={{ color: 'rgba(255,255,255,0.85)', margin: 0, fontSize: '11px' }}>{customerPhone}</p>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {[
               { icon: '👤', label: 'My Profile', onClick: () => { setShowProfile(false); window.dispatchEvent(new Event('open-profile')) } }, ...((role === 'admin' || role === 'editor' || role === 'rider' || sellerUser) ? [{ icon: '🛡️', label: 'Staff Profile', hideOnMobile: false, onClick: () => { setShowProfile(false); window.dispatchEvent(new Event('open-staff-profile')) } }] : []),
                { icon: '❤️', label: 'My Wishlist', onClick: () => setShowProfile(false) },
                ].map((item, i) => (
  
                  <button key={i} onClick={item.onClick} style={{ width: '100%', padding: '14px 16px', background: 'none', border: 'none', borderBottom: '1px solid #f3f4f6', textAlign: 'left', cursor: 'pointer', fontSize: '14px', color: '#1f2937', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '18px' }}>{item.icon}</span>
                    {item.label}
                  </button>
                ))}
                <button onClick={handleLogout} style={{ width: '100%', padding: '14px 16px', background: 'none', border: 'none', borderTop: '1px solid #e5e7eb', textAlign: 'left', cursor: 'pointer', fontSize: '14px', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
                  <span style={{ fontSize: '18px' }}>🚪</span>
                  Logout
                </button>
              </div>
            </>
          ) : (
            <div style={{ padding: '32px 16px', textAlign: 'center' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>👤</div>
              <p style={{ fontSize: '16px', color: '#374151', marginBottom: '16px' }}>লগইন করুন</p>
             <button onClick={() => { setShowProfile(false); if (typeof window !== 'undefined') { window.dispatchEvent(new Event(localStorage.getItem('customer_token') ? 'open-profile' : 'open-login')); } }} style={{ background: PINK, color: 'white', border: 'none', borderRadius: '12px', padding: '12px 24px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}>
                🔑 লগইন করুন
              </button>
            </div>
          )}
        </div>
        <div onClick={() => setShowProfile(false)} style={{ position: 'fixed', inset: 0, zIndex: -1 }} />
      </div>
    )}

    {/* Mobile Bottom Navigation */}
    <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: 'white', borderTop: '1px solid #e5e7eb', display: isMobile ? 'flex' : 'none', justifyContent: 'space-around', alignItems: 'center', height: '60px', zIndex: 100, boxShadow: '0 -2px 8px rgba(0,0,0,0.08)' }}>
      <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '8px 16px' }}>
        <span style={{ fontSize: '20px' }}>🏠</span>
        <span style={{ fontSize: '10px', color: '#6b7280' }}>Home</span>
      </button>
      <button onClick={onMenuClick} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '8px 16px' }}>
        <span style={{ fontSize: '20px' }}>☰</span>
        <span style={{ fontSize: '10px', color: '#6b7280' }}>Category</span>
      </button>
    <button onClick={() => { setShowProfile(false); onCartClick && onCartClick(); }} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '8px 16px', position: 'relative' }}>
        <span style={{ fontSize: '20px' }}>🛒</span>
        {cartCount > 0 && <span style={{ position: 'absolute', top: '4px', right: '8px', background: '#db2777', color: 'white', fontSize: '10px', width: '16px', height: '16px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>{cartCount}</span>}
        <span style={{ fontSize: '10px', color: '#6b7280' }}>Cart</span>
      </button>
      <button style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '8px 16px' }}>
        <span style={{ fontSize: '20px' }}>💬</span>
        <a href="https://wa.me/8801872149655" target="_blank" rel="noreferrer" style={{ fontSize: '10px', color: '#6b7280', textDecoration: 'none' }}>Live Chat</a>
      </button>
      <button onClick={() => setShowProfile(!showProfile)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', padding: '8px 16px' }}>
        <div style={{ width: '24px', height: '24px', borderRadius: '50%', overflow: 'hidden', background: customerName ? '#fbbf24' : '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: customerName ? '12px' : '16px', fontWeight: 'bold', color: customerName ? '#111' : '#6b7280' }}>
          {customerAvatar ? <img src={customerAvatar} alt="avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : customerName ? customerName[0].toUpperCase() : '👤'}
        </div>
        <span style={{ fontSize: '10px', color: '#6b7280' }}>Profile</span>
      </button>
    </div>
   </>
  )
}