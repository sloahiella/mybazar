'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { trackFb } from './fbEvents';
const supabase = createClient(
  'https://jthdtmqrapnfmmmeuqsw.supabase.co',
  'sb_publishable_Eoh22VBAPMLBFnhyXMkq6Q_LqIbOw6J'
);

const PINK = '#db2777';
const PINK_LIGHT = '#fdf2f8';
const PINK_BORDER = '#fbcfe8';

const ADMIN_BKASH = '01872149655';
const ADMIN_NAGAD = '01872149655';

const inputStyle = {
  border: `2px solid ${PINK_BORDER}`,
  borderRadius: '8px',
  padding: '10px 12px',
  width: '100%',
  fontSize: '14px',
  marginTop: '4px',
  boxSizing: 'border-box',
  outline: 'none',
  color: '#1f2937',
  background: 'white',
};
let submitLock = false;
export default function OrderForm({ cart, branch, total, onSuccess, onBack }) {
  const uniqueSellers = [...new Set(cart.map(item => item.seller_id).filter(Boolean))];
  const [form, setForm] = useState({
    name: localStorage.getItem('customer_name') || '',
    phone: localStorage.getItem('customer_phone') || '',
    email: '',
    district: localStorage.getItem('customer_district') || '',
    upazila: localStorage.getItem('customer_upazila') || '',
          address: localStorage.getItem('customer_address') || '',
    vehicle_number: localStorage.getItem('customer_vehicle') || '',
    payment: 'cod',
    transaction_id: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bkashNumber, setBkashNumber] = useState(ADMIN_BKASH);
    const [nagadNumber, setNagadNumber] = useState(ADMIN_NAGAD);
  const [vehicles, setVehicles] = useState([]);
  useEffect(() => {
   supabase.rpc('get_active_vehicles').then(({ data }) => {
      const list = (data || []).map(r => r.vehicle_number);
      setVehicles(list);
    });
  }, []);

  useEffect(() => {
    fetchPaymentNumbers();
  }, []);

  // প্রোফাইলই তথ্যের আসল জায়গা: নাম, ঠিকানা, গাড়ির নম্বর সেখান থেকে ভরা
  useEffect(() => {
    const token = localStorage.getItem('customer_token');
    if (!token) return;
    fetch('/api/customer/me', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    })
      .then(r => r.json())
      .then(d => {
        if (!d.ok || !d.customer) return;
        const c = d.customer;
        setForm(f => ({
          ...f,
          name: c.name || f.name,
          phone: c.phone || f.phone,
          email: c.email || f.email,
          district: c.district || f.district,
          upazila: c.upazila || f.upazila,
          address: c.address || f.address,
          vehicle_number: c.vehicle_number || f.vehicle_number,
        }));
      })
      .catch(() => {});
  }, []);

  async function fetchPaymentNumbers() {
    const pageIds = [...new Set(cart.map(item => item.page_id).filter(Boolean))];
    if (pageIds.length === 0) return;
    const { data } = await supabase.from('pages').select('bkash_number, nagad_number')
      .eq('id', pageIds[0]).single();
    if (data) {
      if (data.bkash_number) setBkashNumber(data.bkash_number);
      if (data.nagad_number) setNagadNumber(data.nagad_number);
    }
  }

   const handle = e => setForm({ ...form, [e.target.name]: e.target.value });
  // 👑 ডেলিভারি ফ্রি কিনা (শুধু দেখানোর জন্য, চার্জ যোগ হয় না)
   const kachaTotal = cart.filter(c => c.is_kacha_bazar).reduce((a, c) => a + c.price_per_unit * c.qty, 0);
  const freeDelivery = total >= 300 && kachaTotal >= 150;
    async function submitOrder() {
    if (submitLock) return;
    if (String(branch.name || '').toLowerCase().includes('lalmohan') && !form.vehicle_number) {
      setError('গাড়ির নম্বর বাছাই করুন!');
      return;
    }
    if (!form.name || !form.phone || !form.address) {
      setError('নাম, ফোন নম্বর এবং ঠিকানা আবশ্যক!');
      return;
    }
    if ((form.payment === 'bkash' || form.payment === 'nagad') && !form.transaction_id) {
      setError('বিকাশ/নগদ এ পেমেন্ট করলে Transaction ID দিতে হবে!');
      return;
    }
    const badPiece = cart.find(item => {
      const u = String(item.unit || '').toLowerCase().trim();
      const isWeight = u === 'kg' || u === 'liter' || u === 'l';
      return !isWeight && !Number.isInteger(Number(item.qty));
    });
    if (badPiece) {
      setError(`"${badPiece.name}"-এর পরিমাণ পূর্ণসংখ্যা হতে হবে। ঝুড়িতে ঠিক করুন।`);
      return;
    }
       const token = localStorage.getItem('customer_token');
    if (!token) {
      alert('নিরাপত্তার জন্য একবার কোড দিয়ে নিশ্চিত করতে হবে। "অর্ডার করুন" আবার চাপুন।');
      onBack();
      return;
    }
    submitLock = true;
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/order/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          branch_id: branch.id,
          customer: {
            name: form.name, email: form.email, phone: form.phone,
            district: form.district, upazila: form.upazila, address: form.address,
            vehicle_number: form.vehicle_number || '', payment: form.payment,
            transaction_id: form.transaction_id || '',
          },
          cart: cart.map(i => ({ id: i.id, qty: i.qty, selectedSize: i.selectedSize || null })),
        }),
      });
      const data = await res.json();
           if (res.status === 401) {
        localStorage.removeItem('customer_token');
        submitLock = false;
        setLoading(false);
        alert('নিরাপত্তার জন্য একবার কোড দিয়ে নিশ্চিত করতে হবে। "অর্ডার করুন" আবার চাপুন।');
        onBack();
        return;
      }
      if (!data.ok) {
        submitLock = false;
        setError(data.message || 'অর্ডার করতে সমস্যা হয়েছে! আবার চেষ্টা করুন।');
        setLoading(false);
        return;
      }

      // 👑 বিস্তারিত ঠিকানা সেভ করা হলো, পরের বার অর্ডার করার সময় auto-fill হবে
      localStorage.setItem('customer_address', form.address);
      localStorage.setItem('customer_vehicle', form.vehicle_number || '');

      setLoading(false);
      trackFb('Purchase', {
        value: Math.round(Number(data.total) || total),
        currency: 'BDT',
        content_type: 'product',
        content_ids: cart.map(c => String(c.id)),
        num_items: cart.length,
      });
      submitLock = false;
      onSuccess(data.orderId, form.phone);
    } catch (e) {
      submitLock = false;
      setError('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন');
      setLoading(false);
    }
  }
 return (
   <div style={{ minHeight: '100vh', background: PINK_LIGHT, display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: PINK, color: 'white', padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', color: 'white', fontSize: '20px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
        <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: 0 }}>অর্ডার ফর্ম</h2>
      </div>

      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ background: 'white', borderRadius: '16px', padding: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          <h3 style={{ fontWeight: 'bold', color: '#374151', marginBottom: '12px', fontSize: '15px' }}>আপনার তথ্য দিন</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label style={{ fontSize: '12px', color: '#6b7280', fontWeight: '500' }}>নাম *</label>
              <input name="name" value={form.name} onChange={handle}
                placeholder="আপনার পূর্ণ নাম"
                readOnly={!!localStorage.getItem('customer_name')}
                style={{ ...inputStyle, background: localStorage.getItem('customer_name') ? '#fdf2f8' : 'white' }} />
            </div>
            <div>
              <label style={{ fontSize: '12px', color: '#6b7280', fontWeight: '500' }}>ফোন নম্বর *</label>
              <input name="phone" value={form.phone} onChange={handle}
                placeholder="01XXXXXXXXX"
                readOnly={!!localStorage.getItem('customer_phone')}
                style={{ ...inputStyle, background: localStorage.getItem('customer_phone') ? '#fdf2f8' : 'white' }} />
            </div>
            <div>
              <label style={{ fontSize: '12px', color: '#6b7280', fontWeight: '500' }}>জেলা</label>
              <input name="district" value={form.district} onChange={handle}
                placeholder="আপনার জেলা"
                readOnly={!!localStorage.getItem('customer_district')}
                style={{ ...inputStyle, background: localStorage.getItem('customer_district') ? '#fdf2f8' : 'white' }} />
            </div>
            <div>
              <label style={{ fontSize: '12px', color: '#6b7280', fontWeight: '500' }}>উপজেলা</label>
              <input name="upazila" value={form.upazila} onChange={handle}
                placeholder="আপনার উপজেলা"
                readOnly={!!localStorage.getItem('customer_upazila')}
                style={{ ...inputStyle, background: localStorage.getItem('customer_upazila') ? '#fdf2f8' : 'white' }} />
            </div>
             <div>
              <label style={{ fontSize: '12px', color: '#6b7280', fontWeight: '500' }}>বিস্তারিত ঠিকানা *</label>
              <textarea name="address" value={form.address} onChange={handle}
                placeholder="গ্রাম/মহল্লা, বাড়ির নাম/নম্বর"
                rows={2}
                style={{ ...inputStyle, resize: 'none' }} />
         </div>
         <div style={{ display: String(branch.name || '').toLowerCase().includes('lalmohan') ? 'block' : 'none' }}>
           <label style={{ fontSize: '12px', color: '#6b7280', fontWeight: '500' }}>গাড়ির নম্বর *</label>
          <input name="vehicle_number" value={form.vehicle_number} onChange={handle}
                placeholder="যেমন: 1"
                autoComplete="off"
                style={{ ...inputStyle, background: 'white' }} />
            </div>
          </div>
        </div>

        <div style={{ background: 'white', borderRadius: '16px', padding: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
          <h3 style={{ fontWeight: 'bold', color: '#374151', marginBottom: '12px', fontSize: '15px' }}>পেমেন্ট পদ্ধতি</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
            {[
              { key: 'cod', label: '🚚 ক্যাশ অন ডেলিভারি' },
              { key: 'bkash', label: '💗 বিকাশ' },
              { key: 'nagad', label: '🟠 নগদ' },
            ].map(method => (
              <button key={method.key}
                onClick={() => setForm({ ...form, payment: method.key, transaction_id: '' })}
                style={{
                  padding: '10px 6px', borderRadius: '12px', fontSize: '12px', fontWeight: '600',
                  border: '2px solid', cursor: 'pointer',
                  borderColor: form.payment === method.key ? PINK : '#e5e7eb',
                  background: form.payment === method.key ? PINK : 'white',
                  color: form.payment === method.key ? 'white' : '#374151',
                }}>
                {method.label}
              </button>
            ))}
          </div>

          {form.payment === 'bkash' && (
            <div style={{ background: '#fdf2f8', border: `1px solid ${PINK_BORDER}`, borderRadius: '12px', padding: '12px', marginTop: '12px' }}>
              <p style={{ fontSize: '13px', fontWeight: 'bold', color: PINK, margin: '0 0 6px 0' }}>💗 বিকাশে পেমেন্ট করুন</p>
              <p style={{ fontSize: '12px', color: '#374151', margin: '3px 0' }}>📱 নম্বর: <strong>{bkashNumber}</strong></p>
              <p style={{ fontSize: '12px', color: '#374151', margin: '3px 0' }}>💰 পরিমাণ: <strong>{total.toFixed(0)} Tk</strong></p>
              <p style={{ fontSize: '11px', color: '#6b7280', margin: '6px 0 0 0' }}>বিকাশ Send Money করে Transaction ID লিখুন</p>
              <input name="transaction_id" value={form.transaction_id} onChange={handle}
                placeholder="Transaction ID লিখুন (যেমন: 8N6A2T3K9P)"
                style={{ ...inputStyle, border: `2px solid ${PINK_BORDER}`, marginTop: '8px' }} />
            </div>
          )}

                   {form.payment === 'nagad' && (
            <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: '12px', padding: '12px', marginTop: '12px' }}>
              <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#ea580c', margin: '0 0 6px 0' }}>🟠 নগদে পেমেন্ট করুন</p>
              <p style={{ fontSize: '12px', color: '#374151', margin: '3px 0' }}>📱 নম্বর: <strong>{nagadNumber}</strong></p>
              <p style={{ fontSize: '12px', color: '#374151', margin: '3px 0' }}>💰 পরিমাণ: <strong>{total.toFixed(0)} Tk</strong></p>
              <p style={{ fontSize: '11px', color: '#6b7280', margin: '6px 0 0 0' }}>নগদ Send Money করে Transaction ID লিখুন</p>
              <input name="transaction_id" value={form.transaction_id} onChange={handle}
                placeholder="Transaction ID লিখুন"
                style={{ ...inputStyle, border: '2px solid #fed7aa', marginTop: '8px' }} />
            </div>
          )}

          {form.payment === 'cod' && (
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px', padding: '12px', marginTop: '12px' }}>
              <p style={{ fontSize: '13px', fontWeight: 'bold', color: '#15803d', margin: '0 0 4px 0' }}>🚚 ক্যাশ অন ডেলিভারি</p>
                  <p style={{ fontSize: '12px', color: '#374151', margin: 0 }}>পণ্য পাওয়ার পর <strong>{total.toFixed(0)} Tk</strong> পরিশোধ করুন।{branch?.name === 'lalmohan' && !freeDelivery && ' (ডেলিভারি চার্জ আলাদা)'}</p>
            </div>
          )}
        </div>

             <div style={{ background: 'white', borderRadius: '16px', padding: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
                           <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', color: PINK, fontSize: '16px' }}>
            <span>সর্বমোট:</span>
            <span>{total.toFixed(0)} Tk</span>
          </div>
                 {branch?.name === 'lalmohan' && (
          <p style={{ fontSize: '12px', margin: '8px 0 0 0', color: freeDelivery ? '#15803d' : '#92400e', fontWeight: '600' }}>
            {freeDelivery ? '🎉 আপনার ডেলিভারি ফ্রি' : '🚚 ডেলিভারি চার্জ প্রযোজ্য, ডেলিভারির সময় রাইডারকে দিতে হবে'}
          </p>
          )}
        </div>

        {error && (
          <p style={{ color: '#ef4444', fontSize: '13px', textAlign: 'center', background: '#fee2e2', padding: '10px', borderRadius: '8px' }}>{error}</p>
        )}
      </div>

     <div style={{ background: 'white', padding: '16px', boxShadow: '0 -4px 12px rgba(0,0,0,0.08)' }}>
        <button onClick={submitOrder} disabled={loading}
          style={{
            width: '100%', background: loading ? '#9ca3af' : PINK, color: 'white',
            border: 'none', borderRadius: '12px', padding: '14px',
            fontSize: '16px', fontWeight: 'bold', cursor: loading ? 'not-allowed' : 'pointer'
          }}>
          {loading ? 'অপেক্ষা করুন...' : 'অর্ডার নিশ্চিত করুন'}
        </button>
      </div>
    </div>
  );
}