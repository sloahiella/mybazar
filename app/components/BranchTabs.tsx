'use client'
import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'

const PINK = '#db2777'

function sortList(branches: any[]) {
  return (branches || [])
    .filter(b => b.is_active !== false)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id)
}

export default function BranchTabs({
  branches,
  selectedId,
  onSelect,
  canReorder = false,
  onSaved,
  overlay = false,
}: {
  branches: any[]
  selectedId: number | string | null | undefined
  onSelect: (b: any) => void
  canReorder?: boolean
  onSaved?: () => void
  overlay?: boolean
}) {
  const [items, setItems] = useState<any[]>(() => sortList(branches))
  const [dragId, setDragId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  const pending = useRef<any>(null)
  const dragging = useRef<number | null>(null)
  const itemsRef = useRef<any[]>(items)
  const before = useRef('')
  const justDragged = useRef(false)
  itemsRef.current = items

  // বাইরের তালিকা বদলালে (রিয়েল-টাইম বা সেভের পর) নতুন ক্রম নেওয়া, টানার মাঝখানে নয়
  useEffect(() => {
    if (dragging.current === null && !saving) setItems(sortList(branches))
  }, [branches])

  function begin(p: any) {
    dragging.current = p.id
    before.current = itemsRef.current.map(x => x.id).join(',')
    setDragId(p.id)
    try { p.el.setPointerCapture(p.pid) } catch (e) {}
  }

  function onPointerDown(e: any, id: number) {
    if (!canReorder || saving) return
    const p: any = { id, x: e.clientX, y: e.clientY, type: e.pointerType, el: e.currentTarget, pid: e.pointerId, timer: null }
    // মাউসে নড়াচড়া শুরু হলেই টানা। আঙুল বা কলমে আধা সেকেন্ড চেপে ধরলে টানা
    if (e.pointerType !== 'mouse') {
      p.timer = setTimeout(() => { if (pending.current === p) begin(p) }, 280)
    }
    pending.current = p
  }

  function onPointerMove(e: any) {
    const p = pending.current
    if (dragging.current === null) {
      if (!p) return
      const dist = Math.hypot(e.clientX - p.x, e.clientY - p.y)
      if (p.type === 'mouse') { if (dist > 6) begin(p) }
      else if (dist > 10) { clearTimeout(p.timer); pending.current = null }
      return
    }
    // টানা চলছে: পয়েন্টারের বাঁয়ে কয়টা অন্য ট্যাব আছে, সেটাই নতুন অবস্থান
    const cur = itemsRef.current
    const id = dragging.current
    let target = 0
    for (const o of cur) {
      if (o.id === id) continue
      const el = refs.current[String(o.id)]
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (e.clientX > r.left + r.width / 2) target++
    }
    const from = cur.findIndex(x => x.id === id)
    if (from !== -1 && target !== from) {
      const next = [...cur]
      const [m] = next.splice(from, 1)
      next.splice(target, 0, m)
      setItems(next)
    }
  }

  async function onPointerUp() {
    const p = pending.current
    if (p) { clearTimeout(p.timer); pending.current = null }
    if (dragging.current === null) return
    dragging.current = null
    setDragId(null)
    // টানার শেষে যে চাপ-ঘটনা আসে, সেটা ট্যাব বাছাই গণ্য হবে না
    justDragged.current = true
    setTimeout(() => { justDragged.current = false }, 60)
    const next = itemsRef.current
    if (next.map(x => x.id).join(',') === before.current) return
    await persist(next)
  }

  async function persist(next: any[]) {
    setSaving(true)
    const results = await Promise.all(
      next.map((b, i) => supabase.from('branches').update({ sort_order: i + 1 }).eq('id', b.id).select('id'))
    )
    const bad = results.some((r: any) => r.error || !r.data || r.data.length === 0)
    if (bad) {
      alert('ক্রম সেভ হয়নি। অ্যাডমিন হিসেবে লগইন আছে কিনা দেখুন।')
      setItems(sortList(branches))
    } else {
      // প্রথম ট্যাবই এখন ডিফল্ট, তাই পুরনো আলাদা ডিফল্ট চিহ্ন সরানো
      await supabase.from('branches').update({ is_default: false }).eq('is_default', true)
      if (onSaved) onSaved()
    }
    setSaving(false)
  }

  if (items.length < 2) return null
if (!overlay) return null

  // overlay: ব্যানারের একদম ওপরের কিনারায় ঝুলে থাকে (top: 10px), নিজে কোনো জায়গা নেয় না।
  // বাইরের ফাঁকা অংশ ক্লিক আটকায় না, শুধু পিলের ভেতরটা সাড়া দেয়
  const wrapStyle: any = overlay
    ? { position: 'absolute', top: '6px', left: 0, right: 0, zIndex: 5, display: 'flex', justifyContent: 'center', padding: '0 8px', pointerEvents: 'none' }
    : { display: 'flex', justifyContent: 'center', padding: '8px 8px 4px' }

  return (
    <div style={wrapStyle}>
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: '4px',
          width: 'max-content', maxWidth: '100%', padding: '4px',
          borderRadius: '999px',
          background: 'rgba(17,24,39,0.75)',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          boxShadow: '0 2px 10px rgba(0,0,0,0.25)',
          overflowX: 'auto', WebkitOverflowScrolling: 'touch', scrollbarWidth: 'none',
          pointerEvents: 'auto',
        }}
      >
        {items.map(b => {
          const on = String(b.id) === String(selectedId)
          const isDrag = dragId === b.id
          return (
            <button
              key={b.id}
              ref={el => { refs.current[String(b.id)] = el }}
              onPointerDown={e => onPointerDown(e, b.id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onClick={() => { if (justDragged.current) return; onSelect(b) }}
              aria-pressed={on}
              style={{
                flexShrink: 0, padding: '5px 12px', borderRadius: '999px', border: 'none',
                background: on ? PINK : 'transparent',
                color: on ? 'white' : 'rgba(255,255,255,0.88)',
                fontSize: '12px', fontWeight: 600,
                cursor: canReorder ? (isDrag ? 'grabbing' : 'grab') : 'pointer',
                touchAction: canReorder ? 'none' : 'auto',
                userSelect: 'none', WebkitUserSelect: 'none',
                transform: isDrag ? 'scale(1.06)' : 'none',
                boxShadow: on ? '0 2px 8px rgba(219,39,119,0.45)' : 'none',
                opacity: saving ? 0.7 : 1,
                transition: isDrag ? 'none' : 'background 0.15s, transform 0.15s, box-shadow 0.15s',
              }}
            >
              {b.tab_label || b.name_bn || b.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}