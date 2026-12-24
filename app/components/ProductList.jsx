'use client';
import CustomerAuth from './CustomerAuth';
import { useEffect, useState, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';
import OrderForm from './OrderForm';
import PageMenu from './PageMenu';
import { trackFb } from './fbEvents';
 const supabase = createClient(
  'https://jthdtmqrapnfmmmeuqsw.supabase.co',
  'sb_publishable_Eoh22VBAPMLBFnhyXMkq6Q_LqIbOw6J'
);
const mobileGridStyle = ``;

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  return isMobile
}

function isOfficeOpen() {
  const now = new Date();
  const totalMinutes = now.getHours() * 60 + now.getMinutes();
 return totalMinutes >= 300 && totalMinutes <= 1440;
}
function StarRating({ productId, isAdmin }) {
  const pid = String(productId);
  const [stat, setStat] = useState({ avg: 0, votes: 0 });
    const [mine, setMine] = useState(0);
  const [canRate, setCanRate] = useState(true);
  const statRef = useRef({ avg: 0, votes: 0 });
  const mineRef = useRef(0);
  const reqRef = useRef(0);

  function setBoth(s, m) {
    statRef.current = s;
    mineRef.current = m;
    setStat(s);
    setMine(m);
  }

  // কে রেটিং দিচ্ছে: অ্যাডমিন (সেশন) বা লগইন-করা কাস্টমার (টোকেন)
  async function authPart() {
    if (isAdmin) {
      const { data: { session } } = await supabase.auth.getSession();
      return session?.access_token ? { headers: { Authorization: `Bearer ${session.access_token}` }, token: null } : null;
    }
    const token = localStorage.getItem('customer_token');
    return token ? { headers: {}, token } : null;
  }

  async function loadStats() {
    const { data } = await supabase.from('product_rating_stats').select('avg_rating, votes').eq('product_id', pid).maybeSingle();
    setBoth({ avg: Number(data?.avg_rating) || 0, votes: data?.votes || 0 }, mineRef.current);
  }

  async function loadMine() {
    const a = await authPart();
    if (!a) return;
    try {
      const res = await fetch('/api/rating', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...a.headers },
        body: JSON.stringify({ action: 'mine', productId: pid, token: a.token }),
      });
      const d = await res.json();
         if (d.ok) { mineRef.current = d.mine || 0; setMine(d.mine || 0); setCanRate(d.canRate !== false); }
    } catch (e) {}
  }

  useEffect(() => {
    mineRef.current = 0;
    setMine(0);
    loadStats();
    loadMine();
    const ch = supabase
      .channel('rating-' + pid + '-' + Date.now())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'product_rating_stats', filter: `product_id=eq.${pid}` }, () => loadStats())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [pid, isAdmin]);

  // চাপার সাথে সাথে পর্দায় বদলায়, সার্ভারে পরে নিশ্চিত হয়
  function applyLocal(newMine) {
    const prev = statRef.current;
    let sum = prev.avg * prev.votes;
    let n = prev.votes;
    if (mineRef.current) { sum -= mineRef.current; n -= 1; }
    if (newMine) { sum += newMine; n += 1; }
    n = Math.max(0, n);
    setBoth({ avg: n > 0 ? sum / n : 0, votes: n }, newMine);
  }

  async function handleRate(val) {
    const a = await authPart();
       if (!a) { alert('রেটিং দিতে আগে লগইন করুন।'); return; }
    if (!isAdmin && !canRate && mineRef.current === 0) { alert('শুধু যিনি এই পণ্য কিনে ডেলিভারি পেয়েছেন, তিনিই রেটিং দিতে পারবেন।'); return; }
    const remove = mineRef.current === val;
    applyLocal(remove ? 0 : val);
    const id = ++reqRef.current;
    try {
      const res = await fetch('/api/rating', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...a.headers },
        body: JSON.stringify({ action: remove ? 'remove' : 'set', productId: pid, rating: val, token: a.token }),
      });
      const data = await res.json();
      if (id !== reqRef.current) return; // এর মধ্যে নতুন চাপ পড়েছে, সেটাই শেষ কথা
      if (!data.ok) {
        alert(data.message || 'রেটিং দেওয়া যায়নি');
        loadStats();
        loadMine();
      } else {
        setBoth({ avg: Number(data.avg) || 0, votes: data.votes || 0 }, data.mine || 0);
      }
    } catch (e) {
      if (id !== reqRef.current) return;
      alert('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন');
      loadStats();
      loadMine();
    }
  }

  const shown = mine > 0 ? mine : Math.round(stat.avg);
  return (
    <div style={{ display: 'flex', gap: '2px', alignItems: 'center', flexWrap: 'wrap' }}>
      {[1, 2, 3, 4, 5].map(i => (
        <span
          key={i}
          onClick={() => handleRate(i)}
          title={mine === i ? 'আপনার ভোট সরাতে আবার চাপুন' : 'রেটিং দিতে ক্লিক করুন'}
          style={{ fontSize: '22px', color: '#db2777', cursor: 'pointer', userSelect: 'none' }}
        >
          {i <= shown ? '★' : '☆'}
        </span>
      ))}
      {stat.votes > 0 && <span style={{ fontSize: '12px', color: '#6b7280', marginLeft: '4px' }}>{stat.avg.toFixed(1)} ({stat.votes})</span>}
    </div>
  );
}
function CategoryGrid({ branch, onSelectPage, products }) {
  const [pages, setPages] = useState([]);
  const [allPages, setAllPages] = useState([]);
  const [rotateIndex, setRotateIndex] = useState(0);

  useEffect(() => { 
    fetchPages(); 
  }, [branch]);

  useEffect(() => {
    const timer = setInterval(() => setRotateIndex(prev => prev + 1), 60000);
    return () => clearInterval(timer);
  }, []);
  async function fetchPages() {
    const { data } = await supabase.from('pages').select('id, name, name_bn, parent_id')
      .eq('branch_id', branch.id).eq('is_active', true).order('sort_order');
    if (data) {
      setAllPages(data);
      setPages(data.filter(p => !p.parent_id));
    }
  }

  function getPageProducts(pageId) {
    // 👑 সাব-পেজ থাকলে সাব-পেজের প্রোডাক্ট অগ্রাধিকার পাবে, না থাকলে নিজের প্রোডাক্ট দেখাবে
    const subIds = allPages.filter(p => String(p.parent_id) === String(pageId)).map(p => p.id);
    if (subIds.length > 0) {
      const subList = products.filter(p => subIds.map(String).includes(String(p.page_id)));
      if (subList.length > 0) return subList;
    }
    return products.filter(p => String(p.page_id) === String(pageId));
  }
  if (pages.length === 0) return null;

  return (
    <div style={{ padding: '0 12px 8px' }}>
      <div className="flex flex-wrap gap-2 justify-between">
        {pages.map(page => {
          const list = getPageProducts(page.id);
          const currentProduct = list.length > 0 ? list[rotateIndex % list.length] : null;
          return (
            <div key={page.id} onClick={() => onSelectPage(page)} className="w-[calc(50%-4px)] md:w-[calc(25%-6px)] cursor-pointer text-center flex-shrink-0">
              <div style={{ position: 'relative', width: '100%', paddingBottom: '100%', borderRadius: '12px', overflow: 'hidden', background: '#e0f2fe', marginBottom: '4px' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                  {currentProduct ? (
                    <img src={currentProduct.image_url} alt={page.name_bn || page.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px' }}>🛍️</div>
                  )}
                </div>
              </div>
              <p style={{ fontSize: '16px', color: '#1f2937', fontWeight: '700', margin: '2px 0 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'center' }}>
                {page.name_bn || page.name}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CartItem({ item, onUpdate, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [newQty, setNewQty] = useState(item.qty.toString());
  const [newUnit, setNewUnit] = useState(item.unit);
  const u = (item.unit || '').toLowerCase().trim();
  const isKg = u === 'kg';
  const isLiter = u === 'liter' || u === 'l';
  const isPiece = !isKg && !isLiter;

  const getActualQty = () => {
    const q = parseFloat(newQty);
    if (!q || q <= 0) return 0;
    if (isKg && newUnit === 'gm') return q / 1000;
      if (isLiter && newUnit === 'ml') return q / 1000;
    return isPiece ? Math.floor(q) : q;
  };
  return (
    <div className="bg-white rounded-xl shadow p-3">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="font-bold text-gray-800">{item.name}</h3>
          <p className="text-xs text-gray-400">{item.price_per_unit} Tk/{item.unit}</p>
          {item.selectedSize && <p style={{ fontSize: '11px', color: '#db2777', fontWeight: 'bold', margin: '4px 0 0 0' }}>সাইজ: {item.selectedSize}</p>}
        </div>
        <div className="flex gap-2">
          <button onClick={() => setEditing(!editing)} className="text-blue-500 text-xs border border-blue-500 px-2 py-1 rounded-lg">Edit</button>
          <button onClick={() => onRemove(item.id, item.selectedSize)} className="text-red-500 text-xs border border-red-500 px-2 py-1 rounded-lg">Remove</button>
        </div>
      </div>
      {editing ? (
        <div className="mt-2 bg-gray-50 rounded-lg p-2">
          <div className="flex gap-1 mb-1">
                    <input type={isPiece ? 'text' : 'number'} inputMode={isPiece ? 'numeric' : 'decimal'} min="0" step={isPiece ? '1' : '0.001'} value={newQty}
              onKeyDown={e => { if (isPiece && ['.', ',', '-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }}
              onChange={e => setNewQty(isPiece ? digitsOnly(e.target.value) : e.target.value)}
              className="border-2 border-gray-300 rounded-lg px-2 py-2 w-full text-sm text-gray-900"
              placeholder="পরিমাণ লিখুন" />
            {!isPiece && (
              <select value={newUnit} onChange={e => setNewUnit(e.target.value)}
                className="border-2 border-gray-300 rounded-lg px-2 py-2 text-sm bg-white">
                {isKg && <><option value={item.unit}>Kg</option><option value="gm">gm</option></>}
                {isLiter && <><option value={item.unit}>Liter</option><option value="ml">ml</option></>}
              </select>
            )}
          </div>
          {newQty && parseFloat(newQty) > 0 && (
            <p className="text-xs text-green-700 font-bold bg-green-50 p-1 rounded mb-2">
              {newQty} {isPiece ? item.unit : newUnit} = {(getActualQty() * item.price_per_unit).toFixed(0)} Tk
            </p>
          )}
          <div className="flex gap-2">
            <button onClick={() => { const a = getActualQty(); if (a > 0) { onUpdate(item.id, a, item.selectedSize); setEditing(false); } }}
              className="bg-green-600 text-white px-3 py-1 rounded-lg text-sm flex-1">সেভ</button>
            <button onClick={() => setEditing(false)} className="bg-gray-200 text-gray-600 px-3 py-1 rounded-lg text-sm">বাতিল</button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between mt-2">
          <span className="text-sm text-gray-600">{item.qty} {item.unit}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {item.image_url && (
              <img src={item.image_url} alt={item.name} style={{ width: '28px', height: '28px', objectFit: 'cover', borderRadius: '6px' }} />
            )}
            <span className="font-bold text-green-700">{(item.price_per_unit * item.qty).toFixed(0)} Tk</span>
          </div>
        </div>
      )}
    </div>
  );
}

function OrderReceiptModal({ order, onClose, isAdmin = false, embedded = false }) {
  const printRef = useRef(null);
  function handlePrint() {
    const content = printRef.current?.innerHTML;
    const win = window.open('', '_blank');
    if (!win || !content) return;
    win.document.write(`<html><head><title>Order #${order.id}</title><style>* { margin:0; padding:0; box-sizing:border-box; } body { font-family: Arial, sans-serif; padding:15mm; }</style></head><body>${content}</body></html>`);
    win.document.close(); win.print();
  }
  function handleSave() {
    const lines = ['সোহেল মার্ট | মাই বাজার', 'sohelmart.com', 'WhatsApp: 01872149655', '════════════════════════════════════════', `তারিখ: ${new Date(order.created_at).toLocaleDateString('bn-BD')}`, `নাম: ${order.customer_name} | ফোন: ${order.customer_phone}`, `ঠিকানা: ${order.address}`, `অর্ডার #: ${order.id}`, '════════════════════════════════════════', ...((order.order_items || []).map(item => `${item.products?.name} × ${item.quantity} = ${(item.price * item.quantity).toFixed(0)} Tk`)), '════════════════════════════════════════', `সর্বমোট: ${order.total_amount} Tk`];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `order-${order.id}.txt`; a.click();
    URL.revokeObjectURL(url);
  }
 return (
   <div style={embedded ? { position: 'absolute', inset: 0, zIndex: 20, background: 'white', overflowY: 'auto' } : { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
      <div style={embedded ? { background: 'white', width: '100%' } : { background: 'white', borderRadius: '16px', width: '100%', maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '16px', borderBottom: '1px solid #e5e7eb', position: 'sticky', top: 0, background: 'white', zIndex: 10 }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#db2777', margin: 0, whiteSpace: 'nowrap' }}>Order ID: #{order.id}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {isAdmin && <button onClick={handlePrint} style={{ background: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '14px', cursor: 'pointer' }}>🖨️ Print</button>}
            <button onClick={handleSave} style={{ background: '#db2777', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '14px', cursor: 'pointer' }}>💾 Save</button>
            <button onClick={onClose} style={{ background: '#e5e7eb', color: '#374151', border: 'none', borderRadius: '8px', padding: '8px 12px', fontSize: '14px', cursor: 'pointer' }}>✕</button>
          </div>
        </div>
        <div ref={printRef} style={{ padding: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2px 1fr', border: '2px solid #db2777', borderRadius: '8px', overflow: 'hidden', marginBottom: '16px' }}>
            <div style={{ padding: '14px' }}>
              <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#1d4ed8', margin: '0 0 6px 0' }}>👤 কাস্টমার তথ্য</p>
              <p style={{ fontSize: '11px', color: '#374151', margin: '3px 0' }}>নাম: <strong>{order.customer_name}</strong></p>
             <p style={{ fontSize: '11px', color: '#374151', margin: '3px 0' }}>
  {order.customer_phone && order.customer_phone.includes('@') 
    ? `ইমেইল: ${order.customer_phone}` 
    : `ফোন: ${order.customer_phone}`}
</p>
              <p style={{ fontSize: '11px', color: '#374151', margin: '3px 0' }}>জেলা: {order.district}, {order.upazila}</p>
              <p style={{ fontSize: '11px', color: '#374151', margin: '3px 0' }}>ঠিকানা: {order.address}</p>
              <p style={{ fontSize: '11px', color: '#374151', margin: '6px 0 2px 0', fontWeight: 'bold' }}>অর্ডার #: {order.id}</p>
            </div>
            <div style={{ background: '#db2777' }} />
            <div style={{ padding: '14px', background: '#fdf2f8' }}>
              <h1 style={{ fontSize: '16px', fontWeight: 'bold', color: '#db2777', margin: '0 0 6px 0' }}>🛒 সোহেল মার্ট</h1>
              <p style={{ fontSize: '11px', color: '#4b5563', margin: '2px 0' }}>🌐 sohelmart.com</p>
              <p style={{ fontSize: '11px', color: '#4b5563', margin: '2px 0' }}>📱 01872149655</p>
              <p style={{ fontSize: '11px', color: '#374151', margin: '6px 0 2px 0' }}>তারিখ: {new Date(order.created_at).toLocaleDateString('bn-BD')}</p>
              <p style={{ fontSize: '11px', color: '#374151', margin: '2px 0' }}>সময়: {new Date(order.created_at).toLocaleTimeString('bn-BD')}</p>
            </div>
          </div>
         <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 4px', marginBottom: '4px', borderBottom: '2px solid #374151' }}>
            <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#374151', margin: 0 }}>পণ্য</p>
            <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#374151', margin: 0 }}>টাকা</p>
          </div>
         {(order.order_items || []).map((item, i) => {
            const displayName = item.product_name || item.products?.name || 'পণ্য';
            const displayImage = item.product_image || item.products?.image_url;
            const displayCode = item.product_code || item.products?.product_code || 'N/A';
            const displayUnit = item.products?.unit || 'pcs';
            return (
              <div key={i} style={{ borderBottom: '1px dashed #d1d5db', padding: '8px 4px' }}>
                <div style={{ display: 'flex', justifycontent: 'space-between', alignItems: 'center' }}>
                  <div style={{ flex: 1, paddingRight: '8px' }}>
                    <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 2px 0' }}>{displayName}</p>
                    {item.selected_size && <p style={{ fontSize: '11px', color: '#db2777', fontWeight: 'bold', margin: '0 0 2px 0' }}>সাইজ: {item.selected_size}</p>}
                    <p style={{ fontSize: '11px', color: '#3b82f6', margin: '0 0 2px 0' }}>কোড: {String(displayCode)}</p>
                    <p style={{ fontSize: '11px', color: '#6b7280', margin: 0 }}>{item.price} Tk/{displayUnit} × {item.quantity} {displayUnit}</p>
                  </div>
                  {displayImage && <img src={displayImage} alt={displayName} style={{ width: '40px', height: '40px', objectFit: 'contain', borderRadius: '6px', margin: '0 8px', flexShrink: 0 }} />}
                  <p style={{ fontSize: '14px', fontWeight: 'bold', color: '#db2777', margin: 0, whiteSpace: 'nowrap' }}>{(item.price * item.quantity).toFixed(0)} Tk</p>
                </div>
              </div>
            );
          })}
          <div style={{ borderTop: '2px solid #374151', marginTop: '8px', paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
            <p style={{ fontSize: '16px', fontWeight: 'bold', color: '#374151', margin: 0 }}>সর্বমোট:</p>
            <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#db2777', margin: 0 }}>{order.total_amount} Tk</p>
          </div>
          <p style={{ textAlign: 'center', fontSize: '12px', color: '#9ca3af', marginTop: '16px', borderTop: '1px solid #e5e7eb', paddingTop: '10px' }}>ধন্যবাদ সোহেল মার্টে কেনাকাটা করার জন্য! 😊</p>
        </div>
      </div>
    </div>
  );
}

function OrdersModal({ onClose, isAdmin = false, embedded = false }) {
  const [phone, setPhone] = useState('');
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      const savedPhone = localStorage.getItem('customer_phone');
      if (savedPhone) { setPhone(savedPhone); fetchOrders(savedPhone); }
    } else { fetchAllOrders(); }
  }, []);

   async function fetchOrders(p) {
    setLoading(true);
    try {
      const token = localStorage.getItem('customer_token');
      const res = await fetch('/api/order/mine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (data.ok) setOrders(data.orders || []);
    } catch (e) {
      console.error('orders fetch error:', e);
    }
    setLoading(false); setSearched(true);
  }
  async function fetchAllOrders() {
    setLoading(true);
    const { data } = await supabase.from('orders').select('*, order_items(*, products(name, name_bn, unit, image_url, product_code))').order('created_at', { ascending: false });
    if (data) setOrders(data);
    setLoading(false); setSearched(true);
  }

  const filteredOrders = orders.filter(o => {
    if (!search) return true;
    const dateStr = new Date(o.created_at).toLocaleDateString('bn-BD');
    const dateStrEn = new Date(o.created_at).toLocaleDateString('en-US');
    return String(o.id).includes(search) || dateStr.includes(search) || dateStrEn.toLowerCase().includes(search.toLowerCase()) || (o.customer_name && o.customer_name.toLowerCase().includes(search.toLowerCase())) || (o.customer_phone && o.customer_phone.includes(search));
  });

  if (selectedOrder) return <OrderReceiptModal order={selectedOrder} onClose={() => setSelectedOrder(null)} isAdmin={isAdmin} embedded={embedded} />;

 return (
    <div style={embedded ? { width: '100%' } : { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '16px' }}>
      <div style={embedded ? { background: 'white', width: '100%' } : { background: 'white', borderRadius: '16px', width: '100%', maxWidth: '440px', maxHeight: '90vh', overflowY: 'auto' }}>
        {!embedded && (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderBottom: '1px solid #e5e7eb', position: 'sticky', top: 0, background: 'white' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#db2777', margin: 0 }}>{isAdmin ? '📋 সব অর্ডার' : '📋 অর্ডার লিস্ট'}</h2>
            <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#9ca3af' }}>✕</button>
          </div>
        )}
        <div style={{ padding: '16px' }}>
          {!isAdmin && (
            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
              <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="ফোন নম্বর দিন" style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', outline: 'none', color: '#1f2937' }} />
              <button onClick={() => fetchOrders(phone)} style={{ background: '#db2777', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '14px', cursor: 'pointer', whiteSpace: 'nowrap', fontWeight: '600' }}>খুঁজুন</button>
            </div>
          )}
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 তারিখ, অর্ডার নম্বর বা নাম..." style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', outline: 'none', marginBottom: '12px', boxSizing: 'border-box', color: '#1f2937' }} />
          {loading && <p style={{ textAlign: 'center', color: '#9ca3af', padding: '32px 0' }}>লোড হচ্ছে...</p>}
          {!loading && searched && orders.length === 0 && <p style={{ textAlign: 'center', color: '#9ca3af', padding: '32px 0' }}>কোনো অর্ডার পাওয়া যায়নি</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filteredOrders.map((order) => (
              <div key={order.id} onClick={() => setSelectedOrder(order)} style={{ background: '#f9fafb', borderRadius: '12px', padding: '12px', cursor: 'pointer', border: '1px solid #e5e7eb' }}>
                <div style={{ display: 'flex', justifycontent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <p style={{ fontWeight: 'bold', color: '#1f2937', fontSize: '14px', margin: '0 0 4px 0' }}>অর্ডার #{order.id}</p>
                    {isAdmin && <p style={{ fontSize: '12px', color: '#374151', margin: '0 0 2px 0' }}>{order.customer_name}</p>}
                    <p style={{ fontSize: '12px', color: '#6b7280', margin: '0 0 2px 0' }}>{new Date(order.created_at).toLocaleDateString('bn-BD')}</p>
                    <p style={{ fontSize: '12px', color: '#6b7280', margin: '0 0 2px 0' }}>{order.order_items?.length} টি পণ্য</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <p style={{ fontWeight: 'bold', color: '#db2777', fontSize: '18px', margin: '0 0 6px 0' }}>{order.total_amount} Tk</p>
                    <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '20px', background: order.status === 'delivered' ? '#dcfce7' : order.status === 'confirmed' ? '#dbeafe' : order.status === 'shipped' ? '#ede9fe' : order.status === 'cancelled' ? '#fee2e2' : '#fef9c3', color: order.status === 'delivered' ? '#15803d' : order.status === 'confirmed' ? '#1d4ed8' : order.status === 'shipped' ? '#7c3aed' : order.status === 'cancelled' ? '#dc2626' : '#854d0e' }}>
                     {order.status === 'delivered' ? '✅ Delivered' : order.status === 'confirmed' ? '✔️ Confirmed' : order.status === 'shipped' ? '🚚 Shipped' : order.status === 'cancelled' ? '❌ Cancelled' : '⏳ Pending'}
                    </span>
                    {order.status === 'shipped' && order.tracking_url && (
                      <a href={order.tracking_url} target="_blank" rel="noreferrer" style={{ display: 'block', marginTop: '6px', background: '#7c3aed', color: 'white', borderRadius: '8px', padding: '6px 12px', fontSize: '12px', textAlign: 'center', textDecoration: 'none', fontWeight: 'bold' }}>🚚 ট্র্যাক করুন</a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SubPageChips({ selectedPage, branch, isAdmin, onSelectPage }) {
  const [subPages, setSubPages] = useState([]);
  const [rootPages, setRootPages] = useState([]);
  const scrollRef = useRef(null);
  const isPaused = useRef(false);
  const isDragging = useRef(false);
  const dragStartX = useRef(0);
  const dragStartScroll = useRef(0);

  useEffect(() => {
    if (selectedPage) { fetchSubPages(selectedPage.id); }
    else { fetchRootPages(); }
  }, [selectedPage, branch]);

  async function fetchSubPages(parentId) {
    const { data } = await supabase.from('pages').select('*').eq('parent_id', parentId).order('sort_order');
    if (data) setSubPages(isAdmin ? data : data.filter(p => p.is_active !== false));
  }

  async function fetchRootPages() {
    const { data } = await supabase.from('pages').select('*').eq('branch_id', branch.id).is('parent_id', null).order('sort_order');
    if (data) setRootPages(isAdmin ? data : data.filter(p => p.is_active !== false));
  }

  const pages = selectedPage ? subPages : rootPages;

  if (pages.length === 0) return null;

  return (
    <div
      ref={scrollRef}
      onMouseEnter={() => { isPaused.current = true; }}
      onMouseLeave={() => { isPaused.current = false; isDragging.current = false; }}
      onMouseDown={e => {
        isDragging.current = true;
        dragStartX.current = e.pageX;
        dragStartScroll.current = scrollRef.current.scrollLeft;
      }}
      onMouseUp={() => { isDragging.current = false; }}
      onMouseMove={e => {
        if (!isDragging.current) return;
        const dx = e.pageX - dragStartX.current;
        scrollRef.current.scrollLeft = dragStartScroll.current - dx;
      }}
      onTouchStart={() => { isPaused.current = true; }}
      onTouchEnd={() => { isPaused.current = false; }}
            style={{
        display: 'flex',
        gap: '12px',
        overflowX: 'auto',
        padding: '4px 2px',
        scrollbarWidth: 'none',
        cursor: 'grab',
      }}
    >
      {pages.map(page => {
        const showArrow = !selectedPage;

        return (
         <button key={page.id} onClick={() => onSelectPage(page)}
            style={{ 
              padding: '4px 0', 
              fontSize: '17px', 
              fontWeight: '700', 
              border: 'none', 
              background: 'none', 
              cursor: 'pointer', 
              whiteSpace: 'nowrap', 
              flexShrink: 0, 
              color: '#374151',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              borderBottom: '2px solid transparent'
            }}
            onMouseEnter={e => { e.currentTarget.style.color = '#db2777'; }}
            onMouseLeave={e => { e.currentTarget.style.color = '#374151'; }}>
            {page.name_bn || page.name}
            {showArrow && <span style={{ fontSize: '12px', color: '#9ca3af' }}>▼</span>}
          </button>
        );
      })}
    </div>
  );
}
// 👑 স্ক্রিনশট ছোট করে আপলোড (সর্বোচ্চ ১০০০ পিক্সেল চওড়া), মোবাইলে দ্রুত লোডের জন্য
async function compressImage(file, maxW = 1000, quality = 0.8) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxW / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(res => canvas.toBlob(b => res(b), 'image/jpeg', quality));
    return blob || file;
  } catch (e) {
    return file;
  }
}

function ReviewImages({ productId, isAdmin }) {
  const pid = String(productId);
  const [items, setItems] = useState([]);
  const [shown, setShown] = useState(2);
  const [uploading, setUploading] = useState(false);
  const [viewer, setViewer] = useState(null);

  async function load() {
    const { data } = await supabase.from('review_images').select('*').eq('product_id', pid).order('created_at', { ascending: false });
    setItems(data || []);
  }

  useEffect(() => {
    setShown(2);
    load();
    // ফিল্টার ছাড়া শোনা হচ্ছে, কারণ মোছার খবর ফিল্টার দিয়ে আসে না। টেবিল ছোট, তাই সমস্যা নেই
    const channel = supabase
      .channel('review-images-' + pid + '-' + Date.now())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'review_images' }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [pid]);

  async function handleUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    for (const file of files) {
      try {
        const blob = await compressImage(file);
        const path = `reviews/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const { error: upErr } = await supabase.storage.from('products').upload(path, blob, { contentType: blob.type || 'image/jpeg' });
        if (upErr) { alert('আপলোড ব্যর্থ: ' + upErr.message); continue; }
        const { data: urlData } = supabase.storage.from('products').getPublicUrl(path);
        const { error: insErr } = await supabase.from('review_images').insert({ product_id: pid, image_url: urlData.publicUrl });
        if (insErr) alert('সেভ ব্যর্থ: ' + insErr.message);
      } catch (err) {
        alert('ছবি আপলোডে সমস্যা: ' + (err?.message || err));
      }
    }
    setUploading(false);
    e.target.value = '';
    load();
  }

  async function remove(item) {
    if (!confirm('এই রিভিউ ছবি মুছে দেবেন?')) return;
    const { error } = await supabase.from('review_images').delete().eq('id', item.id);
    if (error) { alert('মুছতে সমস্যা: ' + error.message); return; }
    const marker = '/object/public/products/';
    const idx = item.image_url.indexOf(marker);
    if (idx > -1) {
      try { await supabase.storage.from('products').remove([decodeURIComponent(item.image_url.slice(idx + marker.length))]); } catch (e) {}
    }
    load();
  }

  if (items.length === 0 && !isAdmin) return null;

  return (
    <div style={{ marginTop: '16px' }}>
      <h3 style={{ fontSize: '15px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 10px 0' }}>⭐ কাস্টমার রিভিউ {items.length > 0 && `(${items.length})`}</h3>

      {isAdmin && (
        <label style={{ display: 'inline-block', background: '#fdf2f8', border: '1px dashed #db2777', color: '#db2777', fontSize: '13px', fontWeight: 'bold', padding: '8px 14px', borderRadius: '10px', cursor: uploading ? 'not-allowed' : 'pointer', marginBottom: '10px' }}>
          {uploading ? 'আপলোড হচ্ছে...' : '📷 রিভিউয়ের ছবি আপলোড করুন'}
          <input type="file" accept="image/*" multiple onChange={handleUpload} disabled={uploading} style={{ display: 'none' }} />
        </label>
      )}

      {items.length === 0 && isAdmin && <p style={{ fontSize: '12px', color: '#9ca3af', margin: '0 0 8px 0' }}>এখনও কোনো রিভিউ ছবি নেই</p>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        {items.slice(0, shown).map(item => (
          <div key={item.id} style={{ position: 'relative', border: '1px solid #e5e7eb', borderRadius: '12px', overflow: 'hidden', background: '#f9fafb' }}>
            <img src={item.image_url} alt="কাস্টমার রিভিউ" loading="lazy" onClick={() => setViewer(item.image_url)} style={{ width: '100%', display: 'block', cursor: 'zoom-in' }} />
            {isAdmin && (
              <button onClick={() => remove(item)} style={{ position: 'absolute', top: '6px', right: '6px', background: 'rgba(239,68,68,0.95)', color: 'white', border: 'none', borderRadius: '6px', padding: '3px 8px', fontSize: '12px', cursor: 'pointer' }}>🗑️</button>
            )}
          </div>
        ))}
      </div>

      {items.length > shown && (
        <button onClick={() => setShown(s => s + 2)} style={{ width: '100%', marginTop: '12px', padding: '10px', borderRadius: '10px', border: '2px solid #db2777', background: 'white', color: '#db2777', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>
          আরও রিভিউ দেখুন ({shown}/{items.length})
        </button>
      )}

      {viewer && (
        <div onClick={() => setViewer(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px', cursor: 'zoom-out' }}>
          <img src={viewer} alt="" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', borderRadius: '8px' }} />
        </div>
      )}
    </div>
  );
}
// পিস পণ্যের পরিমাণের জন্য: শুধু অঙ্ক রাখে (বাংলা অঙ্কও ইংরেজিতে বদলায়), দশমিক বাদ
function digitsOnly(v) {
  return String(v).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g, '');
}
// কেনা দাম আলাদা শুধু-অ্যাডমিনের টেবিলে সেভ (ফাঁকা হলে মুছে দেয়)
async function saveProductCost(productId, value) {
  const v = value === '' || value == null ? null : parseFloat(value);
  if (v == null || Number.isNaN(v)) {
    await supabase.from('product_costs').delete().eq('product_id', productId);
    return;
  }
  await supabase.from('product_costs').upsert({ product_id: productId, cost_price: v });
}
function ReviewsSection({ productId, isAdmin }) {
  const pid = String(productId);
  // অ্যাডমিন বা এডিটর: সব রিভিউ দেখে, অনুমোদন বা মোছে। কাস্টমার: অনুমোদিত রিভিউ আর নিজেরটা
  const isStaff = !!isAdmin || (typeof window !== 'undefined' && localStorage.getItem('role') === 'editor');
  const loggedIn = typeof window !== 'undefined' && !!localStorage.getItem('customer_token');
  const [list, setList] = useState([]);
    const [mine, setMine] = useState(null);
  const [canReview, setCanReview] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState(null);

  async function load() {
    if (isStaff) {
      const { data, error } = await supabase
        .from('reviews')
        .select('id, customer_name, customer_phone, review, is_approved, created_at')
        .eq('product_id', pid)
        .order('created_at', { ascending: false });
      if (error) console.error('reviews load error:', error.message);
      setList(data || []);
      return;
    }
    const { data } = await supabase.from('reviews_public').select('*').eq('product_id', pid).order('created_at', { ascending: false });
    setList(data || []);
    const token = localStorage.getItem('customer_token');
    if (token) {
      try {
        const res = await fetch('/api/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'mine', token, productId: pid }),
        });
        const d = await res.json();
             setMine(d.ok ? (d.review || null) : null);
        if (d.ok) setCanReview(d.canReview !== false);
      } catch (e) {}
    }
  }

  useEffect(() => {
    load();
    if (!isStaff) return;
    const ch = supabase
      .channel('reviews-' + pid + '-' + Date.now())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reviews', filter: `product_id=eq.${pid}` }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [pid, isStaff]);

  async function submit() {
    if (!text.trim() || sending) return;
    const token = localStorage.getItem('customer_token');
    if (!token) { alert('রিভিউ দিতে আগে লগইন করুন।'); return; }
    setSending(true);
    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', token, productId: pid, text }),
      });
      const d = await res.json().catch(() => ({}));
      if (!d.ok) alert(d.message || 'রিভিউ পাঠানো যায়নি');
      else setText('');
    } catch (e) {
      alert('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন');
    }
    setSending(false);
    load();
  }

  async function toggleApprove(r) {
    setBusyId(r.id);
    const { data, error } = await supabase.from('reviews').update({ is_approved: !r.is_approved }).eq('id', r.id).select('id');
    if (error || !data || data.length === 0) alert('এই কাজের অনুমতি নেই বা রিভিউটা আর নেই।');
    setBusyId(null);
    load();
  }

  async function remove(r) {
    if (!confirm('এই রিভিউ মুছে দেবেন?')) return;
    setBusyId(r.id);
    const { data, error } = await supabase.from('reviews').delete().eq('id', r.id).select('id');
    if (error || !data || data.length === 0) alert('মোছা যায়নি। অনুমতি নেই বা রিভিউটা আর নেই।');
    setBusyId(null);
    load();
  }

  const box = { background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: '12px', padding: '10px 12px' };
    const small = { fontSize: '12px', margin: '4px 0 0 0' };
  // কাস্টমারের নিজের রিভিউ নিজের বাক্সে, তাই সবার তালিকায় দ্বিতীয়বার নয়
  const shownList = isStaff ? list : list.filter(r => !mine || r.id !== mine.id);
  const btn = (bg) => ({ background: bg, color: 'white', border: 'none', borderRadius: '8px', padding: '4px 10px', fontSize: '11px', cursor: 'pointer' });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {!isStaff && mine && (
        <div style={box}>
          <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#db2777', margin: 0 }}>✍️ আপনার রিভিউ</p>
          <p style={{ fontSize: '13px', color: '#374151', margin: '4px 0 0 0', whiteSpace: 'pre-wrap' }}>{mine.review}</p>
        </div>
      )}
      {!isStaff && !mine && (loggedIn && canReview ? (
        <div>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="এই পণ্য সম্পর্কে আপনার মতামত লিখুন..."
            rows={3}
            style={{ width: '100%', boxSizing: 'border-box', border: '2px solid #fbcfe8', borderRadius: '10px', padding: '8px 10px', fontSize: '13px', outline: 'none', color: '#1f2937', resize: 'none' }}
          />
          <button onClick={submit} disabled={sending || !text.trim()} style={{ ...btn('#db2777'), padding: '8px 16px', fontSize: '13px', marginTop: '6px', opacity: (sending || !text.trim()) ? 0.5 : 1 }}>
            {sending ? 'পাঠানো হচ্ছে...' : 'রিভিউ দিন'}
          </button>
          <p style={{ ...small, color: '#6b7280' }}>একটা পণ্যে একটাই রিভিউ দেওয়া যায়।</p>
        </div>
      ) : (
        <p style={{ fontSize: '13px', color: '#6b7280', margin: 0 }}>{loggedIn ? 'রিভিউ দিতে এই পণ্যটি কিনে ডেলিভারি পেতে হবে।' : 'রিভিউ দিতে আগে লগইন করুন।'}</p>
      ))}

         {shownList.length === 0 && !mine && <p style={{ fontSize: '13px', color: '#9ca3af', margin: 0 }}>এখনও কোনো রিভিউ নেই।</p>}

            {shownList.map(r => (
        <div key={r.id} style={{ background: '#f9fafb', borderRadius: '10px', padding: '10px 12px', opacity: busyId === r.id ? 0.5 : 1 }}>
          <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#111827', margin: 0 }}>
            {r.customer_name || 'কাস্টমার'}
            {isStaff && r.customer_phone ? <span style={{ fontWeight: 'normal', color: '#6b7280' }}> · 📱 {r.customer_phone}</span> : null}
            {isStaff && (
              <span style={{ marginLeft: '6px', fontSize: '11px', padding: '1px 8px', borderRadius: '20px', background: r.is_approved ? '#dcfce7' : '#fef9c3', color: r.is_approved ? '#15803d' : '#a16207' }}>
                {r.is_approved ? '✅ অনুমোদিত' : '⏳ অপেক্ষায়'}
              </span>
            )}
          </p>
          <p style={{ fontSize: '13px', color: '#374151', margin: '4px 0 0 0', whiteSpace: 'pre-wrap' }}>{r.review}</p>
          {isStaff && (
            <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
              <button onClick={() => toggleApprove(r)} style={btn(r.is_approved ? '#f59e0b' : '#16a34a')}>{r.is_approved ? '🙈 লুকান' : '✅ অনুমোদন'}</button>
              <button onClick={() => remove(r)} style={btn('#ef4444')}>🗑️ মুছুন</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
function OrderSuccessScreen({ orderId, onDone }) {
  const [top, setTop] = useState(0);
  const boxRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);

    const measure = () => {
      let bottom = 0;
      const marked = document.querySelector('[data-site-header]');
      if (marked) {
        bottom = Math.round(marked.getBoundingClientRect().bottom);
      } else {
        // পর্দার মাথার কাছের চওড়া, ছোট-উচ্চতার এলিমেন্টই হেডার (নিজের ওভারলে বাদ)
        const vw = document.documentElement.clientWidth || window.innerWidth;
        const stack = document.elementsFromPoint(vw / 2, 3);
        for (const el of stack) {
          if (boxRef.current && boxRef.current.contains(el)) continue;
          if (el === document.body || el === document.documentElement) continue;
          const r = el.getBoundingClientRect();
          if (r.top <= 1 && r.height >= 30 && r.height <= 160 && r.width >= vw * 0.5) {
            bottom = Math.max(bottom, Math.round(r.bottom));
          }
        }
      }
      setTop(bottom > 0 && bottom < 200 ? bottom : 0);
    };

    measure();
    // অর্ডার ফর্ম বন্ধ হয়ে হেডার ফিরে আসতে সময় লাগে, তাই প্রথম ৩ সেকেন্ড বারবার মাপা
    let ticks = 0;
    const iv = setInterval(() => {
      measure();
      if (++ticks >= 15) clearInterval(iv);
    }, 200);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('resize', measure);
    return () => {
      clearInterval(iv);
      document.body.style.overflow = prev;
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <div ref={boxRef} style={{ position: 'fixed', top, left: 0, right: 0, bottom: 0, zIndex: 90, background: '#fdf2f8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', overflowY: 'auto', overscrollBehavior: 'contain' }}>
      <div style={{ background: 'white', borderRadius: '20px', boxShadow: '0 4px 20px rgba(219,39,119,0.15)', padding: '32px', maxWidth: '400px', width: '100%', textAlign: 'center' }}>
        <div style={{ fontSize: '64px', marginBottom: '16px' }}>🎉</div>
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', color: '#db2777', marginBottom: '8px' }}>অর্ডার সফল!</h2>
        <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#db2777', marginBottom: '24px' }}>#{orderId}</p>
        <button onClick={onDone} style={{ width: '100%', background: '#db2777', color: 'white', border: 'none', borderRadius: '12px', padding: '14px', fontSize: '18px', fontWeight: 'bold', cursor: 'pointer' }}>আবার কেনাকাটা করুন</button>
      </div>
    </div>
  );
}
function ProductDetailModal({ product, onClose, onAdd, onSelectProduct, isAdmin, onNeedLogin }) {
    const unitPrice = Number(product.discount_percent) > 0 ? Math.round(product.price_per_unit * (1 - product.discount_percent / 100)) : product.price_per_unit;
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState(product.unit);
 const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('description');
  const [reviews, setReviews] = useState([]);
  const [reviewText, setReviewText] = useState('');
  const [specifications, setSpecifications] = useState('');
  const [editingSpec, setEditingSpec] = useState(false);
  const [newSpec, setNewSpec] = useState('');
  
  const [listings, setListings] = useState([]);
  const [showOtherSellers, setShowOtherSellers] = useState(false);
  const topRef = useRef(null);

  // 👑 নিচের কোনো পণ্যে চাপলে নতুন পণ্য দেখাতে বক্স উপরে নিয়ে যাওয়া হবে
   useEffect(() => {
    if (topRef.current) topRef.current.scrollTop = 0;
  }, [product.id]);

  useEffect(() => {
    trackFb('ViewContent', {
      content_ids: [String(product.id)],
      content_name: product.name,
      content_type: 'product',
      value: Math.round(product.price_per_unit * (1 - (Number(product.discount_percent) || 0) / 100)),
      currency: 'BDT',
    });
  }, [product.id]);

  const u = (product.unit || '').toLowerCase().trim();
  const isKg = u === 'kg';
  const isLiter = u === 'liter' || u === 'l';
  const isPiece = !isKg && !isLiter;
  const stock = product.stock?.[0]?.quantity || 0;

  // 👑 এডমিনের সেট করা আসল সাইজগুলো ছাড়া অন্য কোনো ফালতু টেক্সট ফিল্টার করার লজিক
  const allValidSizes = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
  const descriptionSizes = product.description && product.description.includes('Size:') 
    ? product.description.split('Size:')[1].split('\n')[0].split(',').map(s => s.trim()).filter(size => allValidSizes.includes(size))
    : [];
  // 👑 Mohasagor প্রোডাক্টের product_variants থেকে আসা সাইজও যোগ করা হলো
  const mohaSizes = product.available_sizes || [];
  const availableSizes = descriptionSizes.length > 0 ? descriptionSizes : mohaSizes;

  const allImages = [];
  if (product.image_url) allImages.push(product.image_url);
  if (product.product_images) {
    product.product_images.sort((a, b) => a.sort_order - b.sort_order).forEach(img => {
      if (img.image_url && img.image_url !== product.image_url) allImages.push(img.image_url);
    });
  }

  useEffect(() => {
    setQty('');
    setUnit(product.unit);
    setCurrentImageIndex(0);
    setActiveTab('description');
    setSelectedSize('');
   async function fetchRelated() {
      const { data } = await supabase.from('products').select('*, stock(*), product_images(*)').eq('page_id', product.page_id).eq('is_active', true).neq('id', product.id).limit(10);
            let combined = data || [];
      // 👑 একই পেজের পণ্য, তাই কাঁচা বাজারের চিহ্ন একই থাকবে
      combined = combined.map(p => ({ ...p, is_kacha_bazar: !!product.is_kacha_bazar }));

      // 👑 এই পেজে assign করা Mohasagor প্রোডাক্টগুলোও যোগ করা হলো
      try {
        const { data: assigns } = await supabase.from('mohasagor_assignments').select('*').eq('page_id', product.page_id);
        if (assigns && assigns.length > 0) {
         
          assigns.forEach(assign => {
            const mp = assign.product_data;
            const mpFakeId = `moha-${assign.mohasagor_product_id}`;
            if (mp && mpFakeId !== String(product.id)) {
              combined.push({
                id: mpFakeId,
                name: mp.name,
                name_bn: mp.name,
                product_code: mp.product_code,
               price_per_unit: assign.custom_price != null ? Number(assign.custom_price) : mp.price,
               cost_price: null,
                available_sizes: (mp.product_variants || []).filter(v => v.attribute === 'Size').map(v => v.variant),
                unit: 'pcs',
                                image_url: mp.thumbnail_img,
                discount_percent: Number(assign.discount_percent) || 0,
                stock: [{ quantity: 100 }],
                is_mohasagor: true,
              });
            }
          });
        }
      } catch (e) {
        console.error('Related mohasagor fetch error:', e);
      }
// 👑 কাস্টমারের জন্য স্টক আউট পণ্য লুকানো হলো, শুধু এডমিন সব দেখবে
      const visibleRelated = isAdmin
        ? combined
        : combined.filter((p) => (p.stock?.[0]?.quantity ?? 0) > 0);
      setRelatedProducts(visibleRelated);
    }
    async function fetchSpec() {
      const { data } = await supabase.from('products').select('specifications').eq('id', product.id).single();
      if (data?.specifications) setSpecifications(data.specifications);
    }
    async function fetchListings() {
      const { data } = await supabase.from('product_listings').select('*, sellers(shop_name)').eq('product_id', product.id).eq('is_active', true).order('price', { ascending: true });
      if (data) setListings(data);
    }
    if (product.page_id) fetchRelated();
    fetchReviews();
    fetchSpec();
    fetchListings();
  }, [product.id]);

  const getActualQty = () => {
    const q = parseFloat(qty);
    if (!q || q <= 0) return 0;
    if (isKg && unit === 'gm') return q / 1000;
    if (isLiter && unit === 'ml') return q / 1000;
    return q;
  };

  async function fetchReviews() {
    const { data } = await supabase.from('reviews_public').select('*').eq('product_id', product.id).order('created_at', { ascending: false });
    if (data) setReviews(data);
  }

  async function submitReview() {
    if (!reviewText.trim()) return;
    const token = localStorage.getItem('customer_token');
    if (!token) { alert('রিভিউ দিতে আগে লগইন করুন।'); return; }
    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add', token, productId: String(product.id), text: reviewText }),
      });
      const data = await res.json().catch(() => ({}));
      if (!data.ok) { alert(data.message || 'রিভিউ পাঠানো যায়নি'); return; }
    } catch (e) {
      alert('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন');
      return;
    }
    setReviewText('');
    fetchReviews();
  }

  async function deleteReview(id) {
    if (!confirm('এই রিভিউ মুছে দেবেন?')) return;
    const headers = { 'Content-Type': 'application/json' };
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers,
        body: JSON.stringify({ action: 'delete', id, token: localStorage.getItem('customer_token') || '' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!data.ok) { alert(data.message || 'মোছা যায়নি'); return; }
    } catch (e) {
      alert('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন');
      return;
    }
    setReviews(reviews.filter(r => r.id !== id));
  }
  async function saveSpec() {
    await supabase.from('products').update({ specifications: newSpec }).eq('id', product.id);
    setSpecifications(newSpec);
    setEditingSpec(false);
  }

  return (
         <div ref={topRef} style={{ position: 'fixed', top: '60px', left: 0, right: 0, bottom: 0, background: 'white', zIndex: 900, overflowY: 'auto' }}>
           <div style={{ background: 'white', borderBottom: '1px solid #f3f4f6', padding: '8px 16px', position: 'sticky', top: 0, zIndex: 100 }}>
        <button onClick={onClose} style={{ background: '#fdf2f8', border: '1px solid #fbcfe8', color: '#db2777', fontSize: '13px', fontWeight: 'bold', padding: '6px 14px', borderRadius: '20px', cursor: 'pointer' }}>← পেছনে</button>
      </div>

      <div style={{ display: 'flex', flexDirection: typeof window !== 'undefined' && window.innerWidth < 768 ? 'column' : 'row', gap: '24px', padding: '16px' }}>
        <div style={{ width: typeof window !== 'undefined' && window.innerWidth < 768 ? '100%' : '45%', flexShrink: 0 }}>
          <img src={allImages[currentImageIndex] || ''} alt={product.name} style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: '12px' }} />
          {allImages.length > 1 && (
            <div style={{ display: 'flex', gap: '6px', marginTop: '8px', flexWrap: 'wrap' }}>
              {allImages.map((img, i) => (
                <img key={i} src={img} alt="" onClick={() => setCurrentImageIndex(i)} style={{ width: '65px', height: '65px', objectFit: 'cover', borderRadius: '8px', cursor: 'pointer', border: i === currentImageIndex ? '2px solid #db2777' : '2px solid #e5e7eb' }} />
              ))}
            </div>
          )}
        </div>
        
        <div style={{ flex: 1 }}>
          <p style={{ fontWeight: 'bold', color: '#1f2937', fontSize: '20px', margin: '0 0 10px 0', lineHeight: 1.4 }}>{product.name}</p>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '16px', borderBottom: '1px solid #f3f4f6', paddingBottom: '12px' }}>
           <StarRating productId={product.id} isAdmin={isAdmin} />
            <span style={{ fontSize: '13px', color: '#4b5563', fontWeight: '700', marginLeft: '4px' }}>{reviews.length || 0} Reviews</span>
            <span style={{ color: '#d1d5db', margin: '0 4px' }}>|</span>
            <span style={{ fontSize: '13px', color: stock > 0 ? '#4b5563' : '#ef4444', fontWeight: '700' }}>
             {stock > 0 ? `Stock ${Math.round(stock * 100) / 100}` : 'Stock 0 ⚠️'}
            </span>
          </div>

       {product.discount_percent > 0 ? (
         <div style={{ margin: '2px 0', display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
        <span style={{ color: '#db2777', fontWeight: 'bold', fontSize: '18px' }}>৳{Math.round(product.price_per_unit * (1 - product.discount_percent / 100))}</span>
       <span style={{ color: '#9ca3af', fontSize: '13px', textDecoration: 'line-through' }}>৳{product.price_per_unit}</span>
        <span style={{ color: '#f97316', fontSize: '12px', fontWeight: 'bold' }}>({Math.round(product.discount_percent)}% ছাড়)</span>
            </div>
          ) : (
             <p style={{ color: '#db2777', fontWeight: '900', fontSize: '24px', margin: '0 0 16px 0' }}>৳{product.price_per_unit}</p>
          )}
          
          {product.product_code && <p style={{ fontSize: '13px', color: '#3b82f6', margin: '0 0 16px 0', fontWeight: '500' }}>পণ্য কোড: {product.product_code}</p>}

          {availableSizes.length > 0 && (
            <div style={{ marginBottom: '18px' }}>
              <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#374151', margin: '0 0 8px 0' }}>Select Size</p>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {availableSizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    style={{
                      minWidth: '40px',
                      height: '34px',
                      padding: '0 12px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      borderRadius: '6px',
                      border: selectedSize === size ? '2px solid #db2777' : '1px solid #d1d5db',
                      background: selectedSize === size ? '#fdf2f8' : 'white',
                      color: selectedSize === size ? '#db2777' : '#374151',
                      cursor: 'pointer',
                      transition: 'all 0.1s ease',
                      display: 'flex',
                      alignItems: 'center',
                      justifycontent: 'center'
                    }}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          {listings.length > 0 && (
            <div style={{ marginBottom: '16px', background: '#f9fafb', borderRadius: '12px', border: '1px solid #e5e7eb', overflow: 'hidden' }}>
              <button 
                onClick={() => setShowOtherSellers(!showOtherSellers)}
                style={{ width: '100%', display: 'flex', justifycontent: 'space-between', alignItems: 'center', padding: '12px 14px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', color: '#1e40af' }}
              >
                <span>🏪 অন্যান্য সেলারদের দাম তুলনা করুন ({listings.length} জন সেলার)</span>
                <span>{showOtherSellers ? '▲' : '▼'}</span>
              </button>
              {showOtherSellers && (
                <div style={{ padding: '0 14px 10px 14px' }}>
                  {listings.map((listing) => (
                    <div key={listing.id} style={{ display: 'flex', justifycontent: 'space-between', alignItems: 'center', padding: '8px 0', borderTop: '1px dashed #e5e7eb' }}>
                      <span style={{ fontSize: '12px', color: '#4b5563' }}>{listing.sellers?.shop_name}</span>
                      <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#db2777' }}>৳{listing.price}</span>
                      <button 
                        onClick={() => {
                         if (stock <= 0) { alert('দুঃখিত, এই পণ্যটি এখন স্টকে নেই!'); return; }
if (availableSizes.length > 0 && !selectedSize) { alert('দয়া করে আগে একটি সাইজ সিলেক্ট করুন আপু!'); return; }
                          onAdd({ ...product, price_per_unit: listing.price, seller_id: listing.seller_id, shop_name: listing.sellers?.shop_name, selectedSize }, 1);
                          onClose();
                        }}
                        style={{ fontSize: '11px', background: '#db2777', color: 'white', border: 'none', borderRadius: '6px', padding: '4px 12px', cursor: 'pointer', fontWeight: 'bold' }}
                      >
                        🛒 Add
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

         <div style={{ display: 'flex', gap: '6px', marginBottom: '12px', maxWidth: '280px' }}>
           <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#374151', display: 'flex', alignItems: 'center', marginRight: '6px' }}>Quantity</span>
            <input 
              type="number" 
              min="1" 
              step={isPiece ? '1' : '0.001'} 
              value={qty} 
             onKeyDown={e => { if (isPiece && ['.', ',', '-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }} onChange={e => setQty(isPiece ? digitsOnly(e.target.value) : e.target.value)}
              className="[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              style={{ 
                border: '1px solid #d1d5db', 
                borderRadius: '8px', 
                padding: '8px', 
                width: '100%', 
                fontSize: '12px', 
                color: '#1f2937', 
                outline: 'none', 
                textAlign: 'center',
                fontFamily: 'Arial, sans-serif', 
                fontWeight: 'bold'
              }} 
              placeholder="পরিমাণ লিখুন"
            />
            {isPiece ? (
           <span style={{ border: '1px solid #e5e7eb', borderRadius: '8px', padding: '0 10px', fontSize: '16px', color: '#111827', fontWeight: '600', background: '#f9fafb', display: 'flex', alignItems: 'center' }}>pcs</span>
            ) : (
           <select value={unit} onChange={e => setUnit(e.target.value)} style={{ border: '1px solid #d1d5db', borderRadius: '8px', padding: '0 4px', fontSize: '12px', background: 'white', color: '#111827', fontWeight: '600' }}>
                {isKg && <><option value={product.unit}>Kg</option><option value="gm">gm</option></>}
                {isLiter && <><option value={product.unit}>L</option><option value="ml">ml</option></>}
              </select>
            )}
          </div>
          
          {qty && parseFloat(qty) > 0 && (
            <p style={{ 
              fontSize: '13px', 
              color: '#db2777', 
              fontWeight: 'bold', 
              background: '#fdf2f8', 
              padding: '6px 12px', 
              borderRadius: '8px', 
              border: '1px solid #fbcfe8', 
              margin: '0 0 14px 0', 
              inlineSize: 'max-content' 
            }}>
              মোট দাম = {(getActualQty() * unitPrice).toFixed(0)} Tk
            </p>
          )}
          
         <button disabled={stock <= 0} onClick={() => { if (stock <= 0) { alert('দুঃখিত, এই পণ্যটি এখন স্টকে নেই!'); return; } const savedPhone = localStorage.getItem('customer_phone'); if (!savedPhone) { onNeedLogin(); return; } if (availableSizes.length > 0 && !selectedSize) { alert('দয়া করে আগে একটি সাইজ সিলেক্ট করুন!'); return; } onAdd({ ...product, seller_id: 'sohel-mart', shop_name: 'Sohel Mart', selectedSize }, getActualQty() || 1); onClose(); }} style={{ background: stock <= 0 ? '#9ca3af' : '#db2777', color: 'white', border: 'none', borderRadius: '12px', padding: '14px', fontSize: '15px', width: '100%', cursor: stock <= 0 ? 'not-allowed' : 'pointer', fontWeight: 'bold', boxShadow: stock <= 0 ? 'none' : '0 4px 12px rgba(219,39,119,0.2)' }}>{stock <= 0 ? '🔴 স্টক আউট' : '🛒 ঝুড়িতে রাখুন'}</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '2px solid #e5e7eb', padding: '0 16px', marginTop: '16px' }}>
        {['description', 'specifications', 'reviews'].map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{ padding: '10px 16px', fontSize: '14px', fontWeight: '500', border: 'none', background: 'none', cursor: 'pointer', borderBottom: activeTab === tab ? '2px solid #db2777' : '2px solid transparent', marginBottom: '-2px', color: activeTab === tab ? '#db2777' : '#6b7280' }}>
            {tab === 'description' ? 'Description' : tab === 'specifications' ? 'Specifications' : `Reviews (${reviews.length})`}
          </button>
        ))}
      </div>

      <div style={{ padding: '16px' }}>
        {activeTab === 'description' && (
          <div style={{ border: '1.5px solid #db2777', borderRadius: '12px', padding: '14px' }}>
            <p style={{ fontSize: '14px', color: '#4b5563', margin: 0, lineHeight: 1.8, whiteSpace: 'pre-line' }}>{product.description && product.description.includes('\nSize:') ? product.description.split('\nSize:')[0] : product.description || 'কোনো বিবরণ নেই।'}</p>
          </div>
        )}
        {activeTab === 'description' && <ReviewImages key={product.id} productId={product.id} isAdmin={isAdmin} />}
        {activeTab === 'specifications' && (
          <div style={{ border: '1.5px solid #e5e7eb', borderRadius: '12px', padding: '14px' }}>
            {isAdmin && !editingSpec && (
              <button onClick={() => { setNewSpec(specifications); setEditingSpec(true); }} style={{ background: '#db2777', color: 'white', border: 'none', borderRadius: '8px', padding: '6px 12px', fontSize: '13px', cursor: 'pointer', marginBottom: '12px' }}>✏️ Edit</button>
            )}
            {editingSpec ? (
              <div>
                <textarea value={newSpec} onChange={e => setNewSpec(e.target.value)} rows={6} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px', width: '100%', fontSize: '13px', color: '#1f2937', outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} placeholder="Specifications লিখুন..." />
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                  <button onClick={saveSpec} style={{ background: '#db2777', color: 'white', border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer' }}>সেভ</button>
                  <button onClick={() => setEditingSpec(false)} style={{ background: '#e5e7eb', color: '#374151', border: 'none', borderRadius: '8px', padding: '8px 16px', fontSize: '13px', cursor: 'pointer' }}>বাতিল</button>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: '14px', color: '#4b5563', margin: 0, lineHeight: 1.8, whiteSpace: 'pre-line' }}>{specifications || 'কোনো Specifications নেই।'}</p>
            )}
          </div>
        )}

      {activeTab === 'reviews' && (
          <ReviewsSection productId={product.id} isAdmin={isAdmin} />
        )}
      </div>

      {relatedProducts.length > 0 && (
        <div style={{ padding: '0 16px 24px' }}>
          <p style={{ fontSize: '16px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 12px 0' }}>🛍️ এই পেজের আরো পণ্য</p>
          <div style={{ display: 'grid', gridTemplateColumns: typeof window !== 'undefined' && window.innerWidth < 768 ? '1fr 1fr' : '1fr 1fr 1fr 1fr', gap: '8px' }}>
            {relatedProducts.map(p => (
              <div key={p.id} onClick={() => onSelectProduct(p)} style={{ background: 'white', borderRadius: '10px', border: '1px solid #e5e7eb', overflow: 'hidden', cursor: 'pointer' }}>
                {p.image_url && <img src={p.image_url} alt={p.name} style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover' }} />}
                <div style={{ padding: '8px' }}>
                  <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 4px 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</p>
                  {p.discount_percent > 0 ? (
                    <div>
                      <span style={{ color: '#db2777', fontWeight: 'bold', fontSize: '14px' }}>৳{Math.round(p.price_per_unit * (1 - p.discount_percent / 100))}</span>
                      {' '}
                      <span style={{ color: '#9ca3af', fontSize: '12px', textDecoration: 'line-through' }}>৳{p.price_per_unit}</span>
                    </div>
                  ) : (
                    <p style={{ color: '#db2777', fontWeight: 'bold', fontSize: '14px', margin: 0 }}>৳{p.price_per_unit}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ProductCard({ product, index, onAdd, isAdmin, isEditor, editorPageId, isSeller, sellerId, onEdit, onDoubleClick, isDragging, onDragHandleDown, onNeedLogin }) {
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState(product.unit);
const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  
  const u = (product.unit || '').toLowerCase().trim();
  const isKg = u === 'kg';
  const isLiter = u === 'liter' || u === 'l';
  const isPiece = !isKg && !isLiter;
    const unitPrice = Number(product.discount_percent) > 0 ? Math.round(product.price_per_unit * (1 - product.discount_percent / 100)) : product.price_per_unit;
 const canEdit = isAdmin || isEditor || (isSeller && String(product.seller_id) === String(sellerId));
  const allValidSizes = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
  const descriptionSizes = product.description && product.description.includes('Size:')
    ? product.description.split('Size:')[1].split('\n')[0].split(',').map(s => s.trim()).filter(size => allValidSizes.includes(size))
    : [];
  const mohaSizes = product.available_sizes || [];
  const availableSizes = descriptionSizes.length > 0 ? descriptionSizes : mohaSizes;
  const allImages = [];
  if (product.image_url) allImages.push(product.image_url);
  if (product.product_images) {
    product.product_images.sort((a, b) => a.sort_order - b.sort_order).forEach(img => { 
      if (img.image_url && img.image_url !== product.image_url) allImages.push(img.image_url); 
    });
  }

  const getActualQty = () => {
    const q = parseFloat(qty);
    if (!q || q <= 0) return 0;
    if (isKg && unit === 'gm') return q / 1000;
    if (isLiter && unit === 'ml') return q / 1000;
    return q;
  };

 return (
    <div 
      data-product-index={index}
      style={{ 
        background: 'white',
        borderRadius: '12px', 
        boxShadow: '0 1px 4px rgba(0,0,0,0.1)', 
        overflow: 'hidden', 
        opacity: isDragging ? 0.5 : 1, 
        border: isDragging ? '2px solid #db2777' : '1px solid #e5e7eb', 
        display: 'flex', 
        flexDirection: 'column', 
        height: '100%',
        position: 'relative'
      }}
    >
      {product.discount_percent > 0 && (
        <span style={{ position: 'absolute', top: '6px', right: '6px', background: '#db2777', color: 'white', fontSize: '10px', fontWeight: 'bold', padding: '2px 6px', borderRadius: '4px', zIndex: 10 }}>
          {Math.round(product.price_per_unit * product.discount_percent / 100)} টাকা সেভ
        </span>
      )}
      {canEdit && (
        <div style={{ display: 'flex', justifycontent: 'flex-end', gap: '4px', padding: '6px 6px 0', flexShrink: 0 }}>
          {isAdmin && <span onPointerDown={e => onDragHandleDown && onDragHandleDown(e)} style={{ background: '#e5e7eb', color: '#6b7280', fontSize: '16px', padding: '8px 12px', borderRadius: '4px', cursor: 'grab', userSelect: 'none', touchAction: 'none' }}>⠿</span>}
          <button
            onClick={() => {
              const url = `https://sohelmart.com?product=${product.id}`;
              navigator.clipboard.writeText(url);
              alert('✅ Link copy হয়েছে!');
            }}
            style={{ background: '#3b82f6', color: 'white', fontSize: '12px', padding: '2px 8px', borderRadius: '4px', border: 'none', cursor: 'pointer' }}
          >🔗</button>
          <button onClick={() => onEdit(product)} style={{ background: '#facc15', color: 'white', fontSize: '12px', padding: '2px 8px', borderRadius: '4px', border: 'none', cursor: 'pointer' }}>✏️</button>
        </div>
      )}
     {allImages.length > 0 && (
        <div style={{ position: 'relative', cursor: 'pointer', flexShrink: 0 }} onClick={() => onDoubleClick(product)}>
         <img src={allImages[currentImageIndex]} loading="lazy" decoding="async" alt={product.name} style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', display: 'block', opacity: (product.stock?.[0]?.quantity || 0) <= 0 ? 0.4 : 1 }} />
          
          {/* 👑 আপনার শর্ত অনুযায়ী ভিজ্যুয়াল ব্যানার: এডমিন/সেলারের স্ক্রিনে স্টক আউট হলে ইমেজের ওপর বড় লাল লেখা ভেসে উঠবে ভাই */}
          {(product.stock?.[0]?.quantity || 0) <= 0 && (
            <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.1)', display: 'flex', alignItems: 'center', justifycontent: 'center' }}>
              <span style={{ background: '#ef4444', color: 'white', fontSize: '12px', fontWeight: '900', padding: '4px 10px', borderRadius: '6px', boxShadow: '0 2px 8px rgba(239,68,68,0.4)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>🔴 স্টক আউট</span>
            </div>
          )}

          {allImages.length > 1 && (
            <div style={{ position: 'absolute', bottom: '4px', left: 0, right: 0, display: 'flex', justifycontent: 'center', gap: '4px' }}>
              {allImages.map((_, i) => <div key={i} style={{ borderRadius: '50%', width: i === currentImageIndex ? '8px' : '6px', height: i === currentImageIndex ? '8px' : '6px', background: i === currentImageIndex ? '#db2777' : '#d1d5db' }} />)}
            </div>
          )}
        </div>
      )}
      <div style={{ padding: '8px', display: 'flex', flexDirection: 'column', flex: 1 }}>
<div onClick={() => onDoubleClick(product)} style={{ cursor: 'pointer', userSelect: 'none', marginBottom: '4px' }}>
        <p style={{ fontWeight: 'bold', color: '#1f2937', fontSize: '17px', lineHeight: '1.4', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>{product.name}</p>
        </div>
        <div style={{ flex: 1 }} />
        
   {product.discount_percent > 0 ? (
                            <div style={{ margin: '2px 0', display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ color: '#db2777', fontWeight: 'bold', fontSize: '18px' }}>৳{Math.round(product.price_per_unit * (1 - product.discount_percent / 100))}</span>
              <span style={{ color: '#9ca3af', fontSize: '13px', textDecoration: 'line-through' }}>৳{product.price_per_unit}</span>
              <span style={{ color: '#f97316', fontSize: '12px', fontWeight: 'bold' }}>({Math.round(product.discount_percent)}% OFF)</span>
            </div>
        ) : (
          <p style={{ color: '#db2777', fontWeight: 'bold', fontSize: '18px', margin: '2px 0' }}>1 {product.unit} = {product.price_per_unit} Tk</p>
        )}
        {isAdmin && product.cost_price && (
          <p style={{ color: '#9333ea', fontSize: '12px', fontWeight: '600', margin: '0 0 4px 0' }}>💰 পাইকারি দাম: {product.cost_price} Tk</p>
        )}
        
        <div style={{ marginTop: '4px' }}>
          <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
          <input type={isPiece ? 'text' : 'number'} inputMode={isPiece ? 'numeric' : 'decimal'} min="0" step={isPiece ? '1' : '0.001'} value={qty} onKeyDown={e => { if (isPiece && ['.', ',', '-', '+', 'e', 'E'].includes(e.key)) e.preventDefault(); }} onChange={e => setQty(isPiece ? digitsOnly(e.target.value) : e.target.value)} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '6px 4px', width: '100%', fontSize: '12px', color: '#1f2937', outline: 'none', minWidth: 0 }} placeholder="পরিমাণ" />
            {!isPiece && (
                         <select value={unit} onChange={e => setUnit(e.target.value)} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '6px 2px', fontSize: '11px', background: 'white', color: '#111827', fontWeight: '600', flexShrink: 0 }}>
                {isKg && <><option value={product.unit}>Kg</option><option value="gm">gm</option></>}
                {isLiter && <><option value={product.unit}>L</option><option value="ml">ml</option></>}
              </select>
            )}
                    {isPiece && <span style={{ border: '2px solid #e5e7eb', borderRadius: '8px', padding: '6px 4px', fontSize: '11px', color: '#111827', fontWeight: '600', background: '#f9fafb', flexShrink: 0 }}>pcs</span>}
          </div>
                {qty && parseFloat(qty) > 0 && <p style={{ fontSize: '11px', color: '#db2777', fontWeight: 'bold', background: '#fdf2f8', padding: '3px 6px', borderRadius: '6px', border: '1px solid #fbcfe8', margin: '0 0 4px 0' }}>= {(getActualQty() * Math.round(product.price_per_unit * (1 - (Number(product.discount_percent) || 0) / 100))).toFixed(0)} Tk</p>}
         {availableSizes.length > 0 && (
            <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '4px' }}>
              {availableSizes.map(size => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(size)}
                  style={{ minWidth: '30px', height: '26px', padding: '0 6px', fontSize: '10px', fontWeight: 'bold', borderRadius: '5px', border: selectedSize === size ? '2px solid #db2777' : '1px solid #d1d5db', background: selectedSize === size ? '#fdf2f8' : 'white', color: selectedSize === size ? '#db2777' : '#374151', cursor: 'pointer' }}
                >
                  {size}
                </button>
              ))}
            </div>
          )}
         <button disabled={(product.stock?.[0]?.quantity || 0) <= 0} onClick={() => { if ((product.stock?.[0]?.quantity || 0) <= 0) { alert('দুঃখিত, এই পণ্যটি এখন স্টকে নেই!'); return; } const savedPhone = localStorage.getItem('customer_phone'); if (!savedPhone) { onNeedLogin(); return; } if (availableSizes.length > 0 && !selectedSize) { alert('দয়া করে আগে একটি সাইজ সিলেক্ট করুন!'); return; } const a = getActualQty(); if (a > 0) onAdd({ ...product, seller_id: 'sohel-mart', shop_name: 'Sohel Mart', selectedSize }, a); else onAdd({ ...product, seller_id: 'sohel-mart', shop_name: 'Sohel Mart', selectedSize }, 1); }} style={{ background: (product.stock?.[0]?.quantity || 0) <= 0 ? '#9ca3af' : '#db2777', color: 'white', border: 'none', borderRadius: '8px', padding: '7px 4px', fontSize: '12px', width: '100%', cursor: (product.stock?.[0]?.quantity || 0) <= 0 ? 'not-allowed' : 'pointer', fontWeight: '500' }}>{(product.stock?.[0]?.quantity || 0) <= 0 ? '🔴 স্টক আউট' : '🛒 ঝুড়িতে রাখুন'}</button>
        </div>
      </div>
    </div>
  );
}

function EditProductModal({ product, onClose, onSave, isAdmin }) {
  const [form, setForm] = useState({ name: product.name || '', name_bn: product.name_bn || '', product_code: product.product_code || '', price_per_unit: product.price_per_unit || '', unit: product.unit || 'Kg', category: product.category || '', category_bn: product.category_bn || '', description: product.description || '', image_url: product.image_url || '', is_active: product.is_active, page_id: product.page_id ? String(product.page_id) : '', sale_price: product.discount_percent > 0 ? Math.round(Number(product.price_per_unit) * (1 - Number(product.discount_percent) / 100)) : '', cost_price: product.cost_price || '' });
  const [stockQty, setStockQty] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [extraImages, setExtraImages] = useState([]);
  const [pages, setPages] = useState([]);
  const currentStock = product.stock?.[0]?.quantity || 0;
   const handle = e => setForm({ ...form, [e.target.name]: e.target.value });
  const allSizesList = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
  const initialSizes = product.description && product.description.includes('Size:') 
    ? product.description.split('Size:')[1].split('\n')[0].split(',').map(s => s.trim())
    : [];
  const [selectedSizes, setSelectedSizes] = useState(initialSizes);

  useEffect(() => { fetchExtraImages(); fetchPages(); }, []);

  async function fetchPages() {
    const { data } = await supabase.from('pages').select('id, name, name_bn').order('name_bn');
    if (data) setPages(data);
  }

  async function fetchExtraImages() {
    const { data } = await supabase.from('product_images').select('*').eq('product_id', product.id).order('sort_order');
    if (data) setExtraImages(data);
  }

  async function uploadMainImage(e) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    const fileName = `${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from('products').upload(fileName, file);
    if (error) { alert('সমস্যা: ' + error.message); setUploading(false); return; }
    const { data: urlData } = supabase.storage.from('products').getPublicUrl(fileName);
    setForm(prev => ({ ...prev, image_url: urlData.publicUrl }));
    setUploading(false);
  }

  async function uploadExtraImage(e) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    const fileName = `${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from('products').upload(fileName, file);
    if (error) { alert('সমস্যা: ' + error.message); setUploading(false); return; }
    const { data: urlData } = supabase.storage.from('products').getPublicUrl(fileName);
    await supabase.from('product_images').insert({ product_id: product.id, image_url: urlData.publicUrl, sort_order: extraImages.length });
    fetchExtraImages(); setUploading(false);
  }

  async function deleteExtraImage(id) {
    await supabase.from('product_images').delete().eq('id', id);
    fetchExtraImages();
  }
   function toDiscountPercent() {
    const price = parseFloat(form.price_per_unit) || 0;
    const sale = parseFloat(form.sale_price) || 0;
    if (sale <= 0 || price <= 0 || sale >= price) return 0;
    return Math.round(((price - sale) / price) * 100 * 10000) / 10000;
  }
  const toggleSize = (size) => {
    if (selectedSizes.includes(size)) {
      setSelectedSizes(selectedSizes.filter(s => s !== size));
    } else {
      setSelectedSizes([...selectedSizes, size]);
    }
  };

  async function save() {
       if (form.sale_price && ((parseFloat(form.sale_price) || 0) >= (parseFloat(form.price_per_unit) || 0) || (parseFloat(form.sale_price) || 0) <= 0)) { alert('বিক্রি দাম মূল দামের চেয়ে কম এবং শূন্যের বেশি হতে হবে!'); return; }
    setLoading(true);
        // 👑 মহাসাগরের পণ্য products টেবিলে নেই, তাই দাম ও ছাড় assignments টেবিলে সেভ হবে
    if (product.is_mohasagor) {
      const mohaId = String(product.id).replace('moha-', '');
            const initialSale = product.discount_percent > 0 ? Math.round(Number(product.price_per_unit) * (1 - Number(product.discount_percent) / 100)) : '';
      const untouched = String(form.sale_price) === String(initialSale) && parseFloat(form.price_per_unit) === Number(product.price_per_unit);
      const upd = { discount_percent: untouched ? (Number(product.discount_percent) || 0) : toDiscountPercent() };
      if ((parseFloat(form.price_per_unit) || 0) !== Number(product.price_per_unit)) upd.custom_price = parseFloat(form.price_per_unit) || null;
          if (localStorage.getItem('role') === 'editor') {
        const oldEff = Number(product.price_per_unit) * (1 - (Number(product.discount_percent) || 0) / 100);
        const newBase = upd.custom_price != null ? upd.custom_price : Number(product.price_per_unit);
        const newEff = newBase * (1 - (upd.discount_percent || 0) / 100);
        if (newEff < oldEff - 0.0001) { alert('এডিটর দাম কমাতে বা ছাড় বাড়াতে পারবে না। শুধু বাড়াতে পারবে।'); setLoading(false); return; }
      }
      const { error: mErr } = await supabase.from('mohasagor_assignments').update(upd).eq('mohasagor_product_id', mohaId);
      if (mErr) { alert('সেভ করতে সমস্যা: ' + mErr.message); setLoading(false); return; }
      setLoading(false); onSave(); onClose();
      return;
    }
    let rawDesc = form.description;
    if (rawDesc.includes('\nSize:')) {
      rawDesc = rawDesc.split('\nSize:')[0];
    }
    const finalDescription = selectedSizes.length > 0 ? `${rawDesc}\nSize: ${selectedSizes.join(', ')}` : rawDesc;

    const initialSale = product.discount_percent > 0 ? Math.round(Number(product.price_per_unit) * (1 - Number(product.discount_percent) / 100)) : '';
    const untouched = String(form.sale_price) === String(initialSale) && parseFloat(form.price_per_unit) === Number(product.price_per_unit);
    const newPct = untouched ? (Number(product.discount_percent) || 0) : toDiscountPercent();
    if (localStorage.getItem('role') === 'editor') {
      const effNew = (parseFloat(form.price_per_unit) || 0) * (1 - newPct / 100);
      const effOld = Number(product.price_per_unit) * (1 - (Number(product.discount_percent) || 0) / 100);
      if (effNew < effOld - 0.0001) { alert('এডিটর দাম কমাতে বা ছাড় বাড়াতে পারবে না। শুধু বাড়াতে পারবে।'); setLoading(false); return; }
    }
    const { error: upErr } = await supabase.from('products').update({ name: form.name, name_bn: form.name_bn, product_code: form.product_code, price_per_unit: parseFloat(form.price_per_unit), unit: form.unit, category: form.category, category_bn: form.category_bn, description: finalDescription, image_url: form.image_url, is_active: form.is_active, page_id: form.page_id ? parseInt(form.page_id) : null, discount_percent: newPct}).eq('id', product.id); if (upErr) { alert('সেভ হয়নি: ' + (upErr.message || 'অনুমতি নেই')); setLoading(false); return; } if (isAdmin) await saveProductCost(product.id, form.cost_price);
    if (stockQty !== '') {
      const newQty = parseFloat(stockQty);
      if (!isNaN(newQty) && newQty >= 0) {
        const { data: existing } = await supabase.from('stock').select('*').eq('product_id', product.id).single();
        if (existing) { await supabase.from('stock').update({ quantity: newQty }).eq('product_id', product.id); }
        else { await supabase.from('stock').insert({ product_id: product.id, quantity: newQty }); }
      }
    }
    setLoading(false); onSave(); onClose();
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifycontent: 'center', zIndex: 9999, padding: '16px' }}>
      <div style={{ background: 'white', borderRadius: '16px', width: '100%', maxWidth: '440px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifycontent: 'space-between', alignItems: 'center', padding: '16px', borderBottom: '1px solid #e5e7eb' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#db2777', margin: 0 }}>✏️ পণ্য Edit</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#9ca3af' }}>✕</button>
        </div>
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>নাম *</label><input name="name" value={form.name} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>বিকল্প নাম</label><input name="name_bn" value={form.name_bn} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>পণ্য কোড</label><input name="product_code" value={form.product_code} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
         <div><label style={{ fontSize: '12px', color: '#6b7280' }}>দাম (বিক্রয়) (Tk)</label><input name="price_per_unit" type="number" value={form.price_per_unit} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
{isAdmin && <div><label style={{ fontSize: '12px', color: '#9333ea', fontWeight: 'bold' }}>💰 কেনা দাম (শুধু আপনি দেখবেন)</label><input name="cost_price" type="number" value={form.cost_price} onChange={handle} placeholder="যত টাকায় কিনেছেন" style={{ border: '2px solid #d8b4fe', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>}
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>ইউনিট</label><select name="unit" value={form.unit} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', background: 'white', color: '#1f2937' }}><option value="Kg">Kg</option><option value="Liter">Liter</option><option value="pcs">pcs</option><option value="packet">Packet</option></select></div>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>পেজ সিলেক্ট করুন</label><select name="page_id" value={form.page_id} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', background: 'white', color: '#1f2937' }}><option value="">-- পেজ সিলেক্ট করুন --</option>{pages.map(page => <option key={page.id} value={page.id}>{page.name_bn || page.name}</option>)}</select></div>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>ক্যাটাগরি (ইং)</label><input name="category" value={form.category} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
       <div><label style={{ fontSize: '12px', color: '#6b7280' }}>ছাড়ের পর বিক্রি দাম (টাকা) — ছাড় না দিলে খালি রাখুন</label><input name="sale_price" type="number" value={form.sale_price} onChange={handle} placeholder="যেমন: 700" style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} />{form.sale_price && Number(form.price_per_unit) > Number(form.sale_price) && <p style={{ fontSize: '12px', color: '#15803d', margin: '4px 0 0 0', fontWeight: '600' }}>= {Math.round((1 - Number(form.sale_price) / Number(form.price_per_unit)) * 100)}% ছাড় (অটো)</p>}</div>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>ক্যাটাগরি (বাং)</label><input name="category_bn" value={form.category_bn} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
          
          <div style={{ background: '#fdf2f8', borderRadius: '10px', padding: '12px', border: '1px solid #fbcfe8' }}>
            <label style={{ fontSize: '12px', color: '#db2777', fontWeight: 'bold' }}>📐 পণ্যের সাইজ নির্ধারণ করুন (Size)</label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
              {allSizesList.map(size => (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  style={{ padding: '6px 12px', fontSize: '12px', borderRadius: '6px', border: '2px solid #db2777', background: selectedSizes.includes(size) ? '#db2777' : 'white', color: selectedSizes.includes(size) ? 'white' : '#374151', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.1s' }}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div style={{ background: '#f0fdf4', borderRadius: '8px', padding: '12px' }}>
            <label style={{ fontSize: '12px', color: '#15803d', fontWeight: 'bold' }}>প্রধান ছবি</label>
            {form.image_url && <img src={form.image_url} alt="main" style={{ width: '100%', objectFit: 'contain', borderRadius: '8px', marginTop: '8px', maxHeight: '120px' }} />}
           <input type="file" accept="image/*" onChange={uploadMainImage} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px', width: '100%', fontSize: '13px', marginTop: '8px', boxSizing: 'border-box' }} />
<p style={{ fontSize: '11px', color: '#6b7280', margin: '6px 0 2px 0' }}>অথবা URL দিন (imgbb.com থেকে)</p>
          <input type="text" placeholder="https://i.ibb.co/..." value={form.image_url} onChange={e => setForm(prev => ({ ...prev, image_url: e.target.value }))} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '13px', boxSizing: 'border-box', outline: 'none', color: '#1f2937', marginTop: '4px' }} />
          </div>
          <div style={{ background: '#eff6ff', borderRadius: '8px', padding: '12px' }}>
            <label style={{ fontSize: '12px', color: '#1d4ed8', fontWeight: 'bold' }}>অতিরিক্ত ছবি</label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
              {extraImages.map(img => (
                <div key={img.id} style={{ position: 'relative' }}>
                  <img src={img.image_url} alt="extra" style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '8px' }} />
                  <button onClick={() => deleteExtraImage(img.id)} style={{ position: 'absolute', top: '-4px', right: '-4px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '50%', width: '18px', height: '18px', fontSize: '10px', cursor: 'pointer' }}>✕</button>
                </div>
              ))}
            </div>
            <input type="file" accept="image/*" onChange={uploadExtraImage} style={{ border: '2px solid #bfdbfe', borderRadius: '8px', padding: '8px', width: '100%', fontSize: '13px', marginTop: '8px', boxSizing: 'border-box' }} />
          {uploading && <p style={{ fontSize: '12px', color: '#3b82f6', marginTop: '4px' }}>আপলোড হচ্ছে...</p>}
          </div>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>বৈশিষ্ট্য</label><textarea name="description" value={form.description && form.description.includes('\nSize:') ? form.description.split('\nSize:')[0] : form.description} onChange={handle} rows={3} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', resize: 'vertical', color: '#1f2937' }} /></div>
          <div style={{ background: '#eff6ff', borderRadius: '8px', padding: '12px' }}>
            <label style={{ fontSize: '12px', color: '#1d4ed8', fontWeight: 'bold' }}>স্টক সেট করুন (বর্তমান: {currentStock} {product.unit})</label>
            <input type="number" min="0" step="0.001" value={stockQty} onChange={e => setStockQty(e.target.value)} placeholder="নতুন স্টক লিখুন" style={{ border: '2px solid #bfdbfe', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '8px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} />
            <p style={{ fontSize: '11px', color: '#6b7280', margin: '4px 0 0 0' }}>* যা লিখবেন সেটাই নতুন স্টক হবে</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '12px', color: '#6b7280' }}>Status:</label>
            <button onClick={() => setForm({ ...form, is_active: !form.is_active })} style={{ padding: '6px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: '500', border: 'none', cursor: 'pointer', background: form.is_active ? '#dcfce7' : '#fee2e2', color: form.is_active ? '#15803d' : '#dc2626' }}>{form.is_active ? '✅ Active' : '❌ Inactive'}</button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', padding: '16px', borderTop: '1px solid #e5e7eb' }}>
          <button onClick={save} disabled={loading || uploading} style={{ background: '#db2777', color: 'white', border: 'none', borderRadius: '12px', padding: '12px', flex: 1, fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', opacity: (loading || uploading) ? 0.5 : 1 }}>{loading ? 'সেভ হচ্ছে...' : 'সেভ করুন'}</button>
          <button onClick={async () => { if (!confirm('পণ্য মুছে দেবেন?')) return; if (localStorage.getItem('role') === 'editor') { alert('এডিটর পণ্য মুছতে পারে না। শুধু অ্যাডমিন পারে।'); return; } await supabase.from('stock').delete().eq('product_id', product.id); await supabase.from('product_images').delete().eq('product_id', product.id); await supabase.from('products').delete().eq('id', product.id); onSave(); onClose(); }} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: '12px', padding: '12px 16px', fontSize: '16px', cursor: 'pointer' }}>🗑️</button>
          <button onClick={onClose} style={{ background: '#e5e7eb', color: '#374151', border: 'none', borderRadius: '12px', padding: '12px 20px', fontSize: '16px', cursor: 'pointer' }}>বাতিল</button>
        </div>
      </div>
    </div>
  );
}

function AddProductModal({ branch, defaultPage, onClose, onSave, isAdmin }) {
  const [form, setForm] = useState({ name: '', name_bn: '', product_code: '', description: '', price_per_unit: '', unit: 'Kg', category: '', category_bn: '', stock: '', image_url: '', page_id: defaultPage?.id || '', sale_price: '', cost_price: '' });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

  const allSizesList = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
 const [selectedSizes, setSelectedSizes] = useState([]);
  const [pages, setPages] = useState([]);

  useEffect(() => { fetchPages(); }, []);

  async function fetchPages() {
    const { data } = await supabase.from('pages').select('id, name, name_bn').order('name_bn');
    if (data) setPages(data);
  }

  async function uploadImage(e) {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    const fileName = `${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from('products').upload(fileName, file);
    if (error) { alert('সমস্যা: ' + error.message); setUploading(false); return; }
    const { data: urlData } = supabase.storage.from('products').getPublicUrl(fileName);
    setForm(prev => ({ ...prev, image_url: urlData.publicUrl }));
    setUploading(false);
  }
  function toDiscountPercent() {
    const price = parseFloat(form.price_per_unit) || 0;
    const sale = parseFloat(form.sale_price) || 0;
    if (sale <= 0 || price <= 0 || sale >= price) return 0;
    return Math.round(((price - sale) / price) * 100 * 10000) / 10000;
  }

  const toggleSize = (size) => {
    if (selectedSizes.includes(size)) {
      setSelectedSizes(selectedSizes.filter(s => s !== size));
    } else {
      setSelectedSizes([...selectedSizes, size]);
    }
  };

  async function save() {
    if (!form.name || !form.product_code || !form.price_per_unit) { alert('নাম, কোড, দাম আবশ্যক!'); return; }
        if (form.sale_price && ((parseFloat(form.sale_price) || 0) >= (parseFloat(form.price_per_unit) || 0) || (parseFloat(form.sale_price) || 0) <= 0)) { alert('বিক্রি দাম মূল দামের চেয়ে কম এবং শূন্যের বেশি হতে হবে!'); return; }
    setLoading(true);
    const finalDescription = selectedSizes.length > 0 ? `${form.description}\nSize: ${selectedSizes.join(', ')}` : form.description;

   const { data: product, error } = await supabase.from('products').insert({ name: form.name, name_bn: form.name_bn, product_code: form.product_code, description: finalDescription, price_per_unit: parseFloat(form.price_per_unit), unit: form.unit, branch_id: branch.id, category: form.category, category_bn: form.category_bn, image_url: form.image_url, page_id: form.page_id ? parseInt(form.page_id) : null, is_active: true, discount_percent: toDiscountPercent()}).select().single();
       if (error) { alert('সমস্যা: ' + error.message); setLoading(false); return; }
    if (isAdmin && form.cost_price) await saveProductCost(product.id, form.cost_price);
    if (form.stock && parseFloat(form.stock) > 0) { await supabase.from('stock').insert({ product_id: product.id, quantity: parseFloat(form.stock) }); }
    alert('পণ্য যোগ হয়েছে!');
    setLoading(false); onSave(); onClose();
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifycontent: 'center', zIndex: 9999, padding: '16px' }}>
      <div style={{ background: 'white', borderRadius: '16px', width: '100%', maxWidth: '440px', maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifycontent: 'space-between', alignItems: 'center', padding: '16px', borderBottom: '1px solid #e5e7eb' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#db2777', margin: 0 }}>+ নতুন পণ্য যোগ</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#9ca3af' }}>✕</button>
        </div>
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>নাম *</label><input name="name" value={form.name} onChange={handle} placeholder="পণ্যের নাম" style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>বিকল্প নাম</label><input name="name_bn" value={form.name_bn} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>পণ্য কোড *</label><input name="product_code" value={form.product_code} onChange={handle} placeholder="P001" style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
         <div><label style={{ fontSize: '12px', color: '#6b7280' }}>দাম (বিক্রয়) *</label><input name="price_per_unit" type="number" value={form.price_per_unit} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
{isAdmin && <div><label style={{ fontSize: '12px', color: '#9333ea', fontWeight: 'bold' }}>💰 কেনা দাম (শুধু আপনি দেখবেন)</label><input name="cost_price" type="number" value={form.cost_price} onChange={handle} placeholder="যত টাকায় কিনেছেন" style={{ border: '2px solid #d8b4fe', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>}
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>ইউনিট</label><select name="unit" value={form.unit} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', background: 'white', color: '#1f2937' }}><option value="Kg">Kg</option><option value="Liter">Liter</option><option value="pcs">pcs</option><option value="packet">Packet</option></select></div>
         <div><label style={{ fontSize: '12px', color: '#6b7280' }}>পেজ সিলেক্ট করুন</label><select name="page_id" value={form.page_id} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', background: 'white', color: '#1f2937' }}><option value="">-- পেজ সিলেক্ট করুন --</option>{pages.map(page => <option key={page.id} value={page.id}>{page.name_bn || page.name}</option>)}</select></div>
      <div><label style={{ fontSize: '12px', color: '#6b7280' }}>ছাড়ের পর বিক্রি দাম (টাকা) — ছাড় না দিলে খালি রাখুন</label><input name="sale_price" type="number" value={form.sale_price} onChange={handle} placeholder="যেমন: 700" style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} />{form.sale_price && Number(form.price_per_unit) > Number(form.sale_price) && <p style={{ fontSize: '12px', color: '#15803d', margin: '4px 0 0 0', fontWeight: '600' }}>= {Math.round((1 - Number(form.sale_price) / Number(form.price_per_unit)) * 100)}% ছাড় (অটো)</p>}</div>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>প্রাথমিক স্টক</label><input name="stock" type="number" value={form.stock} onChange={handle} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', color: '#1f2937' }} /></div>
          
          <div style={{ background: '#fdf2f8', borderRadius: '10px', padding: '12px', border: '1px solid #fbcfe8' }}>
            <label style={{ fontSize: '12px', color: '#db2777', fontWeight: 'bold' }}>📐 পণ্যের সাইজ নির্ধারণ করুন (Size)</label>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
              {allSizesList.map(size => (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  style={{ padding: '6px 12px', fontSize: '12px', borderRadius: '6px', border: '2px solid #db2777', background: selectedSizes.includes(size) ? '#db2777' : 'white', color: selectedSizes.includes(size) ? 'white' : '#374151', cursor: 'pointer', fontWeight: 'bold', transition: 'all 0.1s' }}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={{ fontSize: '12px', color: '#6b7280' }}>প্রধান ছবি</label>
            {form.image_url && <img src={form.image_url} alt="product" style={{ width: '100%', objectFit: 'contain', borderRadius: '8px', marginTop: '8px', maxHeight: '120px' }} />}
           <input type="file" accept="image/*" onChange={uploadImage} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px', width: '100%', fontSize: '13px', marginTop: '8px', boxSizing: 'border-box' }} />
<p style={{ fontSize: '11px', color: '#6b7280', margin: '6px 0 2px 0' }}>অথবা URL দিন (imgbb.com থেকে)</p>
<input type="text" placeholder="https://i.ibb.co/..." value={form.image_url} onChange={e => setForm(prev => ({ ...prev, image_url: e.target.value }))} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '13px', boxSizing: 'border-box', outline: 'none', color: '#1f2937', marginTop: '4px' }} />
          </div>
          <div><label style={{ fontSize: '12px', color: '#6b7280' }}>বৈশিষ্ট্য</label><textarea name="description" value={form.description} onChange={handle} rows={2} style={{ border: '2px solid #d1d5db', borderRadius: '8px', padding: '8px 12px', width: '100%', fontSize: '14px', marginTop: '4px', boxSizing: 'border-box', outline: 'none', resize: 'vertical', color: '#1f2937' }} /></div>
        </div>
        <div style={{ display: 'flex', gap: '8px', padding: '16px', borderTop: '1px solid #e5e7eb' }}>
          <button onClick={save} disabled={loading || uploading} style={{ background: '#db2777', color: 'white', border: 'none', borderRadius: '12px', padding: '12px', flex: 1, fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', opacity: (loading || uploading) ? 0.5 : 1 }}>{loading ? 'যোগ হচ্ছে...' : '+ পণ্য যোগ করুন'}</button>
          <button onClick={onClose} style={{ background: '#e5e7eb', color: '#374151', border: 'none', borderRadius: '12px', padding: '12px 20px', fontSize: '16px', cursor: 'pointer' }}>বাতিল</button>
        </div>
      </div>
    </div>
  );
}


export default function ProductList({ branch, role, onOrderSuccess, onPageChange, openMenu, onMenuClose, openCart, onCartClose, onCartOpenChange, onOrderFormOpenChange }) {
const isMobile = useIsMobile()
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [orderId, setOrderId] = useState(null);
  const [orderFormOpen, setOrderFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showCart, setShowCart] = useState(false);
  const [showOrder, setShowOrder] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [officeOpen] = useState(isOfficeOpen());
  const [editingProduct, setEditingProduct] = useState(null);
  const [selectedName, setSelectedName] = useState(null);
  const [selectedPage, setSelectedPage] = useState(null);
  const [initialPageLoaded, setInitialPageLoaded] = useState(false);
  const [pageHistory, setPageHistory] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalPage, setAddModalPage] = useState(null);
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [showOrders, setShowOrders] = useState(false);
  const [subPageIds, setSubPageIds] = useState([]);
  const [showCustomerOrders, setShowCustomerOrders] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [sellerSearch, setSellerSearch] = useState(null); // 👑 নতুন সেলার সার্চ ডাটা ট্র্যাক স্টেট
    const [sellerProductIds, setSellerProductIds] = useState([]);
  const [visibleCount, setVisibleCount] = useState(24);
  useEffect(() => { setVisibleCount(24); }, [selectedPage, selectedCategory, selectedName, search]);

  useEffect(() => {
    function handleShowOrders() { setShowCustomerOrders(true); }
    window.addEventListener('showCustomerOrders', handleShowOrders);
    return () => window.removeEventListener('showCustomerOrders', handleShowOrders);
  }, []);

  useEffect(() => {
    async function handleHeroSearch(e) {
      const val = e.detail || '';
      setSearch(val);
      setSelectedCategory(null);
      setSelectedName(null);

      if (val.trim().length >= 2) {
        const { data } = await supabase
          .from('sellers')
          .select('id, shop_name, page_id')
          .eq('branch_id', branch.id)
          .ilike('shop_name', `%${val.trim()}%`)
          .limit(1);

        if (data && data.length > 0) {
          setSellerSearch(data[0]);
          const { data: listings } = await supabase.from('product_listings').select('product_id').eq('seller_id', data[0].id).eq('is_active', true);
          if (listings) setSellerProductIds(listings.map(l => l.product_id));
        } else {
          setSellerSearch(null);
          setSellerProductIds([]);
        }
      } else {
        setSellerSearch(null);
      }
    }
    window.addEventListener('heroSearch', handleHeroSearch);
    return () => window.removeEventListener('heroSearch', handleHeroSearch);
  }, [branch]);

  const isAdmin = role === 'admin';
  const isEditor = role === 'editor';
  const isSeller = role === 'seller';
  const editorPageId = isEditor ? localStorage.getItem('editor_page_id') : null;
  const sellerId = isSeller ? localStorage.getItem('seller_id') : null;

  useEffect(() => { fetchProducts(); }, [branch]);
   const urlProductHandled = useRef(false);
  useEffect(() => {
    if (urlProductHandled.current || loading || products.length === 0) return;
    urlProductHandled.current = true;
    const productId = new URLSearchParams(window.location.search).get('product');
    if (!productId) return;
    const found = products.find(p => String(p.id) === String(productId));
    if (found) setSelectedProduct(found);
  }, [products, loading]);
  useEffect(() => {
    async function loadInitialPage() {
      if (initialPageLoaded) return;
      const savedPageId = localStorage.getItem('current_page_id');
      if (savedPageId) {
        const { data: page } = await supabase.from('pages').select('*').eq('id', savedPageId).single();
       if (page) {
          setSelectedPage(page);
          fetchSubPageIds(page.id);
        }
      }
      setInitialPageLoaded(true);
    }
    loadInitialPage();
  }, [branch]);
  useEffect(() => {
    if (openCart) {
      const savedPhone = localStorage.getItem('customer_phone');
      if (savedPhone) {
        setShowCart(true);
      } else {
        setShowCart(true);
      }
      if (onCartClose) onCartClose();
    }
  }, [openCart]);

  async function fetchSubPageIds(pageId) {
    const { data } = await supabase.from('pages').select('id').eq('parent_id', pageId);
    if (data) setSubPageIds(data.map(p => p.id));
    else setSubPageIds([]);
  }

     useEffect(() => {
    const handlePopState = (event) => {
      if (selectedProduct) {
        setSelectedProduct(null);
        return;
      }
      if (showCart) {
        setShowCart(false);
        return;
      }
      if (showOrder) {
        setShowOrder(false);
        return;
      }
      if (selectedPage) {
        const prevPage = pageHistory[pageHistory.length - 1] || null;
        setPageHistory(prev => prev.slice(0, -1));
        setSelectedPage(prevPage);
        setSelectedName(null);
        setSelectedCategory(null);
        localStorage.setItem('current_page_id', prevPage ? String(prevPage.id) : '');
        if (prevPage) fetchSubPageIds(prevPage.id);
        else setSubPageIds([]);
        if (onPageChange) onPageChange(prevPage ? String(prevPage.id) : null);
        return;
      }
      if (showOrders) { setShowOrders(false); return; }
      if (editingProduct) { setEditingProduct(null); return; }
      if (showAddModal) { setShowAddModal(false); return; }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [selectedProduct, showCart, showOrder, selectedPage, pageHistory, showOrders, editingProduct, showAddModal]);

  useEffect(() => {
    if (editingProduct || showAddModal || showOrder || showOrders) {
      window.history.pushState(null, '', window.location.href);
    }
  }, [editingProduct, showAddModal, showOrder, showOrders]);

      useEffect(() => {
    if (onOrderFormOpenChange) onOrderFormOpenChange(showOrder);
    if (showOrder) {
      trackFb('InitiateCheckout', {
        value: Math.round(total),
        currency: 'BDT',
        num_items: cart.length,
        content_ids: cart.map(c => String(c.id)),
        content_type: 'product',
      });
    }
  }, [showOrder]);
    // 👑 স্টক বদলালে (অর্ডার, ক্যান্সেল, অ্যাডমিনের পরিবর্তন) কার্ডে সাথে সাথে নতুন সংখ্যা
  useEffect(() => {
    const applyRow = (row) => {
      setProducts(prev => prev.map(p => String(p.id) === String(row.product_id)
        ? { ...p, stock: [{ ...(p.stock?.[0] || {}), quantity: row.quantity }] }
        : p));
    };

    const ch = supabase
      .channel('stock-live-' + Date.now())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock' }, (payload) => {
        console.log('stock realtime:', payload.eventType, payload.new);
        if (payload.new && payload.new.product_id != null) applyRow(payload.new);
      })
      .subscribe((status) => { console.log('stock channel:', status); });

    // খবর কোনো কারণে না এলে ধরার জন্য: সাইটে ফিরলে আর প্রতি ১ মিনিটে একবার সব স্টক মিলিয়ে নেওয়া
    const refreshAll = async () => {
      if (document.visibilityState !== 'visible') return;
      const { data } = await supabase.from('stock').select('product_id, quantity');
      if (!data) return;
      const map = new Map(data.map(r => [String(r.product_id), r.quantity]));
      setProducts(prev => prev.map(p => map.has(String(p.id))
        ? { ...p, stock: [{ ...(p.stock?.[0] || {}), quantity: map.get(String(p.id)) }] }
        : p));
    };
    document.addEventListener('visibilitychange', refreshAll);
    const poll = setInterval(refreshAll, 60000);

    return () => {
      supabase.removeChannel(ch);
      document.removeEventListener('visibilitychange', refreshAll);
      clearInterval(poll);
    };
  }, []);
    function closeProduct() {
    setSelectedProduct(null);
    if (window.location.search.includes('product=')) {
      window.history.replaceState(null, '', selectedPage ? `?page=${selectedPage.id}` : window.location.pathname);
    }
  }
    // পিস পণ্যের পরিমাণ সবসময় পূর্ণসংখ্যা হয়ে ঝুড়িতে ঢুকবে (কেজি, লিটারে দশমিক চলবে)
  function addToCartSafe(product, qty) {
    const u = String(product?.unit || '').toLowerCase().trim();
    const isWeight = u === 'kg' || u === 'liter' || u === 'l';
    const q = isWeight ? qty : Math.max(1, Math.floor(Number(qty) || 1));
    return addToCart(product, q);
  }
     // 👑 পণ্যের পরিবর্তন রিফ্রেশ ছাড়া: বদল হলে শুধু সেই পণ্য, নতুন পণ্য যোগ হলে তালিকা নতুন করে আনা, মোছা হলে সরিয়ে ফেলা
  const fetchRef = useRef(null);
  fetchRef.current = fetchProducts;
  useEffect(() => {
    const keys = ['price_per_unit', 'discount_percent', 'name', 'name_bn', 'unit', 'image_url', 'description', 'is_active'];
    let timer = null;
    const refetchSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (fetchRef.current) fetchRef.current(); }, 1200);
    };
    const ch = supabase
      .channel('products-live-' + Date.now())
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'products' }, (payload) => {
        const row = payload.new;
        if (!row || row.id == null) return;
        setProducts(prev => {
          let changed = false;
          const next = prev.map(p => {
            if (String(p.id) !== String(row.id)) return p;
            if (keys.every(k => p[k] === row[k])) return p;
            changed = true;
            const patch = {};
            keys.forEach(k => { patch[k] = row[k]; });
            return { ...p, ...patch };
          });
          if (!changed) return prev;
          return next.filter(p => p.is_active !== false);
        });
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'products' }, () => refetchSoon())
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'products' }, (payload) => {
        const id = payload.old && payload.old.id;
        if (id == null) return;
        setProducts(prev => prev.filter(p => String(p.id) !== String(id)));
      })
      .subscribe();
    return () => { clearTimeout(timer); supabase.removeChannel(ch); };
  }, []);
   async function fetchProducts() {
    setLoading(true);
    try {
      let query = supabase.from('products').select('*, stock(*), product_images(*)').eq('branch_id', branch.id).eq('is_active', true).order('sort_order', { ascending: true });
      if (isSeller && sellerId) query = query.eq('seller_id', sellerId);
      const wantsMoha = branch.id === 1;

      // 👑 তিনটা কাজ একসাথে, একটার পর একটা নয়
      const [prodRes, kachaRes, assignRes] = await Promise.all([
        query,
        supabase.from('pages').select('id').eq('is_kacha_bazar', true),
        wantsMoha ? supabase.from('mohasagor_assignments').select('*').range(0, 9999) : Promise.resolve({ data: [] }),
      ]);

      const kachaPageIds = new Set((kachaRes.data || []).map(p => String(p.id)));
      let allProducts = (prodRes.data || []).map(p => ({ ...p, is_kacha_bazar: kachaPageIds.has(String(p.page_id)) }));

      if (wantsMoha) {
        (assignRes.data || []).forEach(assign => {
          const mp = assign.product_data;
          if (!mp) return;
          allProducts.push({
            id: `moha-${assign.mohasagor_product_id}`,
            name: mp.name,
            name_bn: mp.name,
            product_code: mp.product_code,
            price_per_unit: assign.custom_price != null ? Number(assign.custom_price) : mp.price,
            cost_price: mp.sale_price || null,
            available_sizes: (mp.product_variants || []).filter(v => v.attribute === 'Size').map(v => v.variant),
            unit: 'pcs',
            category: mp.category,
            category_bn: mp.category,
            description: mp.details || '',
            image_url: mp.thumbnail_img,
            is_active: true,
            page_id: assign.page_id,
            discount_percent: Number(assign.discount_percent) || 0,
            sort_order: assign.sort_order ?? 999,
            stock: [{ quantity: (mp.stock_status || '').toLowerCase().includes('out') || (mp.stock_status || '').toLowerCase().includes('unavailable') ? 0 : 100 }],
            product_images: (mp.product_images || []).map((img) => ({ image_url: img.product_image, sort_order: 0 })),
            is_mohasagor: true,
          });
        });
      }
     
            // 👑 কেনা দাম শুধু অ্যাডমিনের সেশনে আসে (আলাদা বন্ধ টেবিল থেকে)
      if (isAdmin) {
        const [pc, mc] = await Promise.all([
          supabase.from('product_costs').select('product_id, cost_price'),
          supabase.from('mohasagor_costs').select('mohasagor_product_id, cost_price'),
        ]);
        const pcm = new Map((pc.data || []).map(r => [String(r.product_id), r.cost_price]));
        const mcm = new Map((mc.data || []).map(r => [String(r.mohasagor_product_id), r.cost_price]));
        allProducts = allProducts.map(p => {
          const c = p.is_mohasagor ? mcm.get(String(p.id).replace('moha-', '')) : pcm.get(String(p.id));
          return { ...p, cost_price: c != null ? c : null };
        });
      }
    setProducts(allProducts);
    } catch (e) {
      console.error('fetchProducts error:', e);
    }
    setLoading(false);
  }

  const dragItem = useRef(null);
  const dragOverItem = useRef(null);
  const autoScrollTimer = useRef(null);

  function startDrag(index, e) {
    e.preventDefault();
    e.stopPropagation();
    dragItem.current = index;
    dragOverItem.current = index;
    setDragIndex(index);
    setDragOverIndex(index);
    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  }

 function handlePointerMove(e) {
    e.preventDefault();
    const y = e.clientY;
    const edge = 90;
    if (y < edge) {
      if (!autoScrollTimer.current) autoScrollTimer.current = setInterval(() => window.scrollBy(0, -12), 16);
    } else if (y > window.innerHeight - edge) {
      if (!autoScrollTimer.current) autoScrollTimer.current = setInterval(() => window.scrollBy(0, 12), 16);
    } else if (autoScrollTimer.current) {
      clearInterval(autoScrollTimer.current);
      autoScrollTimer.current = null;
    }

    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cardEl = el && el.closest('[data-product-index]');
    if (cardEl) {
      const idx = parseInt(cardEl.getAttribute('data-product-index'), 10);
      if (!isNaN(idx) && idx !== dragOverItem.current) {
        dragOverItem.current = idx;
        setDragOverIndex(idx);
      }
    }
  }

  async function handlePointerUp() {
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', handlePointerUp);
    if (autoScrollTimer.current) { clearInterval(autoScrollTimer.current); autoScrollTimer.current = null; }
    await handleDrop();
  }

 async function handleDrop() {
    const from = dragItem.current; const to = dragOverItem.current;
    if (from === null || to === null || from === to) { setDragIndex(null); setDragOverIndex(null); return; }
   const currentProducts = selectedPage
      ? products.filter(p => String(p.page_id) === String(selectedPage.id) || subPageIds.map(String).includes(String(p.page_id)))
      : products;
    const items = Array.from(currentProducts);
    // 👑 Insert-shift এর বদলে সরাসরি swap করা হলো, বাকি সবার পজিশন অপরিবর্তিত থাকবে
    const temp = items[from];
    items[from] = items[to];
    items[to] = temp;
    dragItem.current = null; dragOverItem.current = null;
    setDragIndex(null); setDragOverIndex(null);
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.is_mohasagor) {
        const mohaId = String(item.id).replace('moha-', '');
        await supabase.from('mohasagor_assignments').update({ sort_order: i }).eq('page_id', item.page_id).eq('mohasagor_product_id', mohaId);
      } else {
        await supabase.from('products').update({ sort_order: i }).eq('id', item.id);
      }
    }
    fetchProducts();
  }
  const getFilteredProductsForMenu = () => {
    if (sellerSearch) {
      return products.filter(p => sellerProductIds.includes(p.id));
    }
    return products;
  };
  const categories = [...new Set(getFilteredProductsForMenu().filter(p => !p.is_mohasagor).map(p => p.category))].filter(Boolean);

  // ✅ ফিক্সড ডিসপ্লে ও আপনার শর্ত অনুযায়ী স্টক ফিল্টার লজিক ভাই
  const getDisplayProducts = () => {
    let baseProducts = products;

    if (sellerSearch) {
      baseProducts = products.filter(p => sellerProductIds.includes(p.id));
    } else if (selectedPage) {
      baseProducts = products.filter(p => String(p.page_id) === String(selectedPage.id) || subPageIds.map(String).includes(String(p.page_id)));
    } else {
      // 👑 সেফটি লক: হোম পেজে ক্যাটাগরি গ্রিডকে ডিস্টার্ব না করে শুধু সার্চবক্স ব্যবহার করলে প্রোডাক্ট আনার রাস্তা খোলা রাখা হলো ভাই
      baseProducts = search ? products : [];
    }

    // 👑 আপনার মেইন শর্ত: সাধারণ কাস্টমার হলে স্টক ০ হলে হাইড হবে, কিন্তু এডমিন/সেলার হলে হাইড হবে না—সব দেখবে ভাই!
    // 👑 ১00% সেফ ফিল্টার: ডাটাবেজ অবজেক্ট নাল (Null) থাকলেও সাইট ক্র্যাশ করবে না ভাই
   if (!isAdmin && !isEditor && !isSeller) { 
      baseProducts = baseProducts.filter(p => {
        const productStock = p.stock && p.stock[0] ? parseFloat(p.stock[0].quantity) : 0;
        return productStock > 0;
      }); 
    }
    
    if (search !== '' && !sellerSearch) {
      let allBase = (isAdmin || isEditor) ? baseProducts : baseProducts.filter(p => (p.stock?.[0]?.quantity || 0) > 0);
      let filtered = allBase.filter(p => String(p.name || '').toLowerCase().includes(search.toLowerCase()) || (p.name_bn && String(p.name_bn).toLowerCase().includes(search.toLowerCase())) || (p.product_code && String(p.product_code).toLowerCase().includes(search.toLowerCase())) || (p.category && String(p.category).toLowerCase().includes(search.toLowerCase())) || (p.category_bn && String(p.category_bn).includes(search)));
      return filtered;
    }

    if (selectedName) {
      return baseProducts.filter(p => p.name === selectedName);
    }
    
    if (selectedCategory) baseProducts = baseProducts.filter(p => p.category === selectedCategory);
    
  if (!isAdmin && !isEditor && !isSeller) {
      const seen = new Set();
       return baseProducts.filter(p => { if (p.is_mohasagor) return true; if (seen.has(p.name)) return false; seen.add(p.name); return true; });
    }
    return baseProducts;
  };

  const displayProducts = getDisplayProducts();

     function addToCart(rawProduct, qty) {
    // 👑 ছাড় থাকলে ঝুড়িতে ছাড়ের পরের দামই যাবে (ছাড় দুবার কাটা ঠেকাতে discount_percent ০ করা হলো)
    const dp = Number(rawProduct.discount_percent) || 0;
    const product = dp > 0
      ? { ...rawProduct, original_price: rawProduct.price_per_unit, price_per_unit: Math.round(rawProduct.price_per_unit * (1 - dp / 100)), discount_percent: 0 }
      : rawProduct;
    // 👑 স্টকের বেশি পরিমাণ ঝুড়িতে রাখা যাবে না (ঝুড়িতে আগে থেকে থাকা পরিমাণসহ হিসাব)
    const stockQty = parseFloat(product.stock?.[0]?.quantity) || 0;
    const alreadyInCart = cart.filter(c => c.id === product.id).reduce((s, c) => s + c.qty, 0);
    if (alreadyInCart + qty > stockQty + 0.0001) {
      alert(`দুঃখিত, এই পণ্যের স্টকে মাত্র ${stockQty} ${product.unit} আছে${alreadyInCart > 0 ? ` (আপনার ঝুড়িতে আগেই ${alreadyInCart} ${product.unit} আছে)` : ''}।`);
      return;
    }
      trackFb('AddToCart', {
      content_ids: [String(product.id)],
      content_name: product.name,
      content_type: 'product',
      value: Math.round(product.price_per_unit * qty),
      currency: 'BDT',
    });
    const existing = cart.find(c => c.id === product.id && c.selectedSize === product.selectedSize);
    if (existing) { setCart(cart.map(c => c.id === product.id && c.selectedSize === product.selectedSize ? { ...c, qty: parseFloat((c.qty + qty).toFixed(3)) } : c)); return; }
    const cartSellerIds = [...new Set(cart.map(c => c.seller_id).filter(Boolean))];
    const newSellerId = product.seller_id;
    if (newSellerId && cartSellerIds.length > 0 && !cartSellerIds.includes(newSellerId)) {
      const confirmed = window.confirm(`প্রিয় কাস্টমার! 🛵 ${cartSellerIds.length + 1}টি দোকান থেকে অর্ডার করতে হলে — ডেলিভারি চার্জ ৳১০ বাড়বে।\n\nঠিক আছে, ঝুড়িতে রাখুন?`);
      if (!confirmed) return;
    }
    setCart([...cart, { ...product, qty }]);
  }

    function updateCartQty(id, qty, size) {
    if (qty <= 0) { setCart(cart.filter(c => !(c.id === id && c.selectedSize === size))); return; }
    const item = cart.find(c => c.id === id && c.selectedSize === size);
    const stockQty = parseFloat(item?.stock?.[0]?.quantity) || 0;
    const otherSizes = cart.filter(c => c.id === id && c.selectedSize !== size).reduce((s, c) => s + c.qty, 0);
    if (item && otherSizes + qty > stockQty + 0.0001) {
      alert(`দুঃখিত, এই পণ্যের স্টকে মাত্র ${stockQty} ${item.unit} আছে।`);
      return;
    }
    setCart(cart.map(c => (c.id === id && c.selectedSize === size) ? { ...c, qty } : c));
  }

  function removeFromCart(id, size) { setCart(cart.filter(c => !(c.id === id && c.selectedSize === size))); }
   const total = cart.reduce((a, c) => a + c.price_per_unit * c.qty, 0);

  // 👑 ফ্রি ডেলিভারির হিসাব (শুধু দেখানোর জন্য, চার্জ যোগ হয় না)
  const kachaTotal = cart.filter(c => c.is_kacha_bazar).reduce((a, c) => a + c.price_per_unit * c.qty, 0);
  const needKacha = Math.max(0, Math.ceil(150 - kachaTotal));
  const remainingTotal = Math.max(0, Math.ceil(300 - total - needKacha));
  const freeDelivery = needKacha === 0 && remainingTotal === 0;
  const hintParts = [];
  if (needKacha > 0) hintParts.push(`আরও ${needKacha} টাকার কাঁচা বাজার`);
  if (remainingTotal > 0) hintParts.push(`আরও ${remainingTotal} টাকার যেকোনো পণ্য`);
  const deliveryHint = freeDelivery ? '🎉 আপনার ডেলিভারি ফ্রি!' : `🚚 ফ্রি ডেলিভারি পেতে ${hintParts.join(' এবং ')} নিন`;
const handlePageSelect = (page) => {
    if (page) {
      setPageHistory(prev => [...prev, selectedPage]);
      window.history.pushState({ page: page.id }, '', `?page=${page.id}`);
    } else {
      setPageHistory([]);
      window.history.pushState(null, '', window.location.pathname);
    }
    setSelectedPage(page);
    setSelectedName(null);
    setSelectedCategory(null);
    localStorage.setItem('current_page_id', page ? String(page.id) : '');
    localStorage.setItem('current_page_name', page ? (page.name_bn || page.name) : '');
    if (page) fetchSubPageIds(page.id);
    else setSubPageIds([]);
    if (onPageChange) onPageChange(page ? String(page.id) : null);
  };
   if (showCart) {
    const inOrders = showCustomerOrders;
    const closeAll = () => { setShowCustomerOrders(false); setShowCart(false); };
    const loggedIn = typeof window !== 'undefined' && !!localStorage.getItem('customer_token');
    const rowBtn = { width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', background: 'white', border: 'none', borderBottom: '1px solid #f3f4f6', cursor: 'pointer', fontSize: '15px', color: '#374151', textAlign: 'left', flexShrink: 0 };
    return (
      <div className="sm-overlay" onClick={closeAll}>
        {/* .sm-sheet-এ position: relative আছে, রসিদ এর ওপর ভর করেই পুরো কার্ড ঢাকে */}
        <div className="sm-sheet" onClick={e => e.stopPropagation()}>
          {/* হেডার: ঝুড়িতে ← কার্ট বন্ধ করে, Order List-এ ← ঝুড়িতে ফেরায় */}
          <div style={{ background: '#df1d75', color: 'white', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '12px', height: '56px', flexShrink: 0 }}>
            <button onClick={() => (inOrders ? setShowCustomerOrders(false) : closeAll())} style={{ background: 'none', border: 'none', color: 'white', fontSize: '20px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
            <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: 0 }}>{inOrders ? '📦 Order List' : '🛒 আপনার ঝুড়ি'}</h2>
            {!inOrders && cart.length > 0 && <span style={{ background: 'rgba(255,255,255,0.2)', padding: '4px 10px', borderRadius: '20px', fontSize: '13px' }}>{cart.length} টি</span>}
          </div>

          {inOrders ? (
            // এই স্ক্রল-বাক্সে position বা transform দেবেন না, নইলে রসিদ পুরো কার্ড ঢাকবে না
            <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', background: 'white' }}>
              {loggedIn ? (
                <OrdersModal embedded onClose={() => setShowCustomerOrders(false)} isAdmin={false} />
              ) : (
                <div style={{ padding: '24px 16px', textAlign: 'center' }}>
                  <p style={{ color: '#6b7280', fontSize: '14px', margin: '0 0 12px 0' }}>অর্ডার দেখতে আগে লগইন করুন।</p>
                  <button onClick={() => { closeAll(); window.dispatchEvent(new Event('open-login')); }} style={{ background: '#db2777', color: 'white', border: 'none', borderRadius: '10px', padding: '10px 20px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}>লগইন করুন</button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* চাপলে তবেই অর্ডার লিস্ট খোলে, নিজে থেকে আসে না */}
              <button onClick={() => setShowCustomerOrders(true)} style={rowBtn}>
                <span style={{ fontSize: '18px' }}>📦</span>
                <span style={{ flex: 1, fontWeight: 600 }}>Order List</span>
                <span style={{ color: '#9ca3af', fontSize: '18px' }}>›</span>
              </button>

              {cart.length > 0 && (
                <>
                  <div className="p-4 space-y-3" style={{ flex: 1, overflowY: 'auto', minHeight: 0, background: '#fdf2f8' }}>
                    {cart.map(item => <CartItem key={`${item.id}-${item.selectedSize}`} item={item} onUpdate={updateCartQty} onRemove={removeFromCart} />)}
                  </div>
                  <div style={{ background: 'white', padding: '16px', boxShadow: '0 -4px 12px rgba(0,0,0,0.08)', flexShrink: 0 }}>
                    {branch?.name === 'lalmohan' && (
                      <div style={{ background: freeDelivery ? '#f0fdf4' : '#fffbeb', border: `1px solid ${freeDelivery ? '#bbf7d0' : '#fde68a'}`, borderRadius: '10px', padding: '10px 12px', marginBottom: '12px', fontSize: '13px', color: freeDelivery ? '#15803d' : '#92400e', fontWeight: '600', textAlign: 'center' }}>
                        {deliveryHint}
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <span style={{ fontWeight: 'bold', color: '#374151', fontSize: '18px' }}>Total:</span>
                      <span style={{ fontWeight: 'bold', color: '#db2777', fontSize: '20px' }}>{total.toFixed(0)} Tk</span>
                    </div>
                    <button onClick={() => { if (officeOpen) { setShowCart(false); setShowOrder(true); } }} style={{ width: '100%', background: officeOpen ? '#db2777' : '#9ca3af', color: 'white', border: 'none', borderRadius: '12px', padding: '14px', fontSize: '18px', fontWeight: 'bold', cursor: officeOpen ? 'pointer' : 'not-allowed' }}>{officeOpen ? 'অর্ডার করুন' : '🔴 অফিস বন্ধ'}</button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    );
  }
  if (showOrder) {
    const savedPhone = localStorage.getItem('customer_phone');
       if (!savedPhone || !localStorage.getItem('customer_token')) {
      return <CustomerAuth onSuccess={(data) => { localStorage.setItem('customer_phone', data.phone); localStorage.setItem('customer_name', data.name); localStorage.setItem('customer_district', data.district); localStorage.setItem('customer_upazila', data.upazila); setShowOrder(true); }} />;
    }
        return (
      <div className="sm-form-overlay">
        <div className="sm-form-sheet">
          <OrderForm cart={cart} branch={branch} total={total} onBack={() => setShowOrder(false)} onSuccess={(id, phone) => { setOrderId(id); setShowOrder(false); setCart([]); setShowCart(false); if (onOrderSuccess) onOrderSuccess(id, phone); }} />
        </div>
      </div>
    );
    }
  if (orderId) {
    return <OrderSuccessScreen orderId={orderId} onDone={() => { setOrderId(null); setShowCart(false); }} />;
  }
  return (
    <div className="pb-40">
      {selectedProduct && (
        <ProductDetailModal
         product={products.find(p => String(p.id) === String(selectedProduct.id)) || selectedProduct}
          onClose={closeProduct}
       onAdd={addToCartSafe}
          onSelectProduct={(p) => setSelectedProduct(p)} 
          isAdmin={isAdmin}
         onNeedLogin={() => { setSelectedProduct(null); const event = new CustomEvent('needCustomerAuth'); window.dispatchEvent(event); }}
        />
      )}
      {showOrders && <OrdersModal onClose={() => setShowOrders(false)} isAdmin={isAdmin || isEditor} />}
      {showCustomerOrders && <OrdersModal embedded onClose={() => setShowCustomerOrders(false)} isAdmin={false} />}
     {editingProduct && <EditProductModal product={editingProduct} onClose={() => setEditingProduct(null)} onSave={fetchProducts} isAdmin={isAdmin} />}
     {showAddModal && <AddProductModal branch={branch} defaultPage={addModalPage} onClose={() => setShowAddModal(false)} onSave={fetchProducts} isAdmin={isAdmin} />}

     <PageMenu
        branch={branch}
        selectedPage={selectedPage}
        isOpenFromParent={openMenu}
        onCloseFromParent={onMenuClose}
        onSelectPage={handlePageSelect}
        isAdmin={isAdmin}
        onAddProduct={(page) => { setAddModalPage(page); setShowAddModal(true); }}
        onShowOrders={() => setShowOrders(true)}
        role={role} // 👑 এই ১টি লাইন নতুন যোগ হলো ভাই, যাতে চাইল্ড পেজগুলোও কারেন্ট ব্রাঞ্চ ডাটা পায়
      />

      <div className="px-4 pt-1">
        <div className="flex items-center gap-2 mb-0.5">
          {selectedPage && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button onClick={() => {
                const prevPage = pageHistory[pageHistory.length - 1] || null;
                setPageHistory(prev => prev.slice(0, -1));
                setSelectedPage(prevPage);
                setSelectedName(null);
                setSelectedCategory(null);
                localStorage.setItem('current_page_id', prevPage ? String(prevPage.id) : '');
                localStorage.setItem('current_page_name', prevPage ? (prevPage.name_bn || prevPage.name) : '');
                if (prevPage) fetchSubPageIds(prevPage.id);
                else setSubPageIds([]);
                if (onPageChange) onPageChange(prevPage ? String(prevPage.id) : null);
                window.history.pushState(null, '', prevPage ? `?page=${prevPage.id}` : window.location.pathname);
              }} style={{ fontSize: '12px', color: '#6b7280', background: '#f3f4f6', border: 'none', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer' }}>
                ← {pageHistory[pageHistory.length - 1]?.name_bn || pageHistory[pageHistory.length - 1]?.name || 'হোম'}
              </button>
              <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#db2777' }}>{selectedPage.name_bn || selectedPage.name}</span>
            </div>
          )}
          {(isAdmin || isEditor) && (
            <button onClick={() => { setAddModalPage(selectedPage); setShowAddModal(true); }} style={{ background: '#db2777', color: 'white', fontSize: '12px', padding: '8px 12px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: '600', whiteSpace: 'nowrap' }}>+ পণ্য যোগ</button>
          )}
        </div>
        <SubPageChips selectedPage={selectedPage} branch={branch} isAdmin={isAdmin} onSelectPage={handlePageSelect} />
      </div>
{!selectedPage && (
      <div className="px-4 py-1.5">
    <div style={{ display: 'flex', alignItems: 'center', width: '100%', background: 'white', borderRadius: '30px', overflow: 'hidden', border: '2px solid #fbcfe8', padding: 'clamp(2px, 0.5vw, 4px)' }}>
          <span style={{ paddingLeft: 'clamp(8px, 2vw, 12px)', fontSize: 'clamp(12px, 3vw, 15px)', color: '#9ca3af' }}>🔍</span>
          <input 
            type="text" 
            placeholder="পণ্যের নাম, কোড বা দোকানের নাম লিখুন..." 
            value={search} 
            onChange={async e => { 
              const val = e.target.value; 
              setSearch(val); 
              setSelectedCategory(null); 
              setSelectedName(null); 
              
              if (val.trim().length >= 2) { 
                const { data } = await supabase
                  .from('sellers')
                  .select('id, shop_name, page_id')
                  .eq('branch_id', branch.id)
                  .ilike('shop_name', `%${val.trim()}%`)
                  .limit(1); 
                  
                if (data && data.length > 0) { 
                  setSellerSearch(data[0]); 
                  const { data: listings } = await supabase.from('product_listings').select('product_id').eq('seller_id', data[0].id).eq('is_active', true);
                  if (listings) setSellerProductIds(listings.map(l => l.product_id));
                } else { 
                  setSellerSearch(null); 
                  setSellerProductIds([]);
                }
              } else { 
                setSellerSearch(null); 
              } 
            }} 
            style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', padding: 'clamp(8px, 2vw, 10px)', color: '#1f2937', fontSize: 'clamp(12px, 3vw, 14px)', fontWeight: '500', background: 'transparent' }} 
          />
          <button
            onClick={() => {}}
            style={{ background: '#db2777', color: 'white', border: 'none', padding: 'clamp(8px, 2vw, 10px) clamp(12px, 4vw, 22px)', fontSize: 'clamp(11px, 3vw, 13px)', fontWeight: 'bold', cursor: 'pointer', borderRadius: '26px', whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            Search
          </button>
        </div>
      </div>
      )}
      {!selectedPage && !search && !selectedCategory && !selectedName && (
        <>
         <CategoryGrid branch={branch} onSelectPage={handlePageSelect} role={role} products={products} />
        </>
      )}
        
      {sellerSearch && (
        <div style={{ margin: '0 16px 8px', background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: '12px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ color: '#db2777', fontWeight: 'bold', fontSize: '14px' }}>🏪 {sellerSearch.shop_name} এর দোকান</span>
          <button onClick={() => { setSellerSearch(null); setSearch(''); }} style={{ color: '#ef4444', fontWeight: 'bold', fontSize: '18px', background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
        </div>
      )}

      {selectedName && (
        <div className="px-4 mb-2">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: '12px', padding: '8px 12px' }}>
            <span style={{ color: '#db2777', fontWeight: '500', fontSize: '13px' }}>🔍 {selectedName} এর সব পণ্য</span>
            <button onClick={() => setSelectedName(null)} style={{ marginLeft: 'auto', color: '#ef4444', fontWeight: 'bold', fontSize: '18px', background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
          </div>
        </div>
      )}

      {(selectedPage || search || selectedCategory || selectedName || sellerSearch) && (
        <div className="px-4 flex gap-2 overflow-x-auto pb-1.5">
          <button onClick={() => { setSelectedCategory(null); setSelectedName(null); }} style={{ padding: '6px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: '500', whiteSpace: 'nowrap', border: '2px solid #db2777', cursor: 'pointer', background: !selectedCategory && !selectedName ? '#db2777' : 'white', color: !selectedCategory && !selectedName ? 'white' : '#db2777' }}>সব পণ্য</button>
          {categories.map(cat => {
            const catProducts = products.filter(p => p.category === cat);
            const catName = catProducts[0]?.category_bn || cat;
            return <button key={cat} onClick={() => { setSelectedCategory(cat); setSelectedName(null); }} style={{ padding: '6px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: '500', whiteSpace: 'nowrap', border: '2px solid #db2777', cursor: 'pointer', background: selectedCategory === cat ? '#db2777' : 'white', color: selectedCategory === cat ? 'white' : '#db2777' }}>{catName} ({catProducts.length})</button>;
          })}
        </div>
      )}

      {isAdmin && <p style={{ fontSize: '12px', textAlign: 'center', color: '#f59e0b', marginBottom: '4px' }}>⠿ আইকন ধরে Drag করে পণ্য সাজান</p>}
      {loading && <p style={{ textAlign: 'center', color: '#9ca3af', marginTop: '40px' }}>লোড হচ্ছে...</p>}

      {(!selectedPage && !search && !selectedCategory && !selectedName && !sellerSearch) ? null : (
        <>
          <style>{mobileGridStyle}</style>
          {/* 👑 আল্টিমেট পারফেক্ট ফিক্স: w-max এবং max-w-full দিয়ে জোরাজুরি ছাড়াই কার্ড দুটোকে পাশাপাশি আনা হলো ভাই */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-1.5 pt-0">
{(isAdmin ? displayProducts : displayProducts.slice(0, visibleCount)).map((product, index) => (
             <ProductCard  
                key={product.id} 
                product={product} 
                index={index}
             onAdd={addToCartSafe}
                onNeedLogin={() => { const event = new CustomEvent('needCustomerAuth'); window.dispatchEvent(event); }}
                isAdmin={isAdmin} 
                isEditor={isEditor} 
                editorPageId={editorPageId} 
                isSeller={isSeller}
                sellerId={sellerId}
                onEdit={setEditingProduct}
                onDoubleClick={(p) => {
                  setSelectedProduct(p);
                  window.history.pushState({ productDetail: true }, '', `?product=${p.id}`);
                }} 
                isDragging={dragIndex === index} 
                onDragHandleDown={(e) => startDrag(index, e)} 
              />
            ))}
                        {!isAdmin && displayProducts.length > visibleCount && (
              <button onClick={() => setVisibleCount(c => c + 24)} className="col-span-full" style={{ padding: '12px', borderRadius: '12px', border: '2px solid #db2777', background: 'white', color: '#db2777', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', margin: '8px 0' }}>
                আরও দেখান ({visibleCount}/{displayProducts.length})
              </button>
            )}
            {!loading && displayProducts.length === 0 && (
              <p className="col-span-full text-center text-gray-400 mt-10">
                কোনো পণ্য পাওয়া যায়নি
              </p>
            )}
          </div>
        </>
      )}

      {cart && cart.length > 0 && (() => {
        const totalItems = cart.reduce((sum, item) => sum + (parseFloat(item.qty) || 0), 0);
        const totalPrice = cart.reduce((sum, item) => {
          const price = item.discount_percent > 0 
            ? item.price_per_unit * (1 - item.discount_percent / 100) 
            : item.price_per_unit;
          return sum + (price * (parseFloat(item.qty) || 0));
        }, 0);

        return (
          <div 
            onClick={() => {
              setShowCart(true);
              window.history.pushState({ cartView: true }, '', `?cart=true`);
            }} 
            style={{ 
              position: 'fixed', 
              bottom: isMobile ? '60px' : '0', 
              left: 0, 
              right: 0, 
              background: '#db2777', 
              color: 'white', 
              padding: '16px', 
              cursor: 'pointer',
              zIndex: 99999,
              boxShadow: '0 -4px 12px rgba(0,0,0,0.1)'
            }}
          >
<div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>🛒 {Math.round(totalItems)} টি পণ্য</span>
              <span style={{ fontWeight: 'bold', fontSize: '18px' }}>{Math.round(totalPrice).toFixed(0)} Tk</span>
              <span>ঝুড়ি দেখুন →</span>
            </div>
          </div>
        );
      })()}
    </div>
  );
}