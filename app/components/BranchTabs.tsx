'use client'

const PINK = '#db2777'

export default function BranchTabs({
  branches,
  selectedId,
  onSelect,
}: {
  branches: any[]
  selectedId: number | string | null | undefined
  onSelect: (b: any) => void
}) {
  const list = (branches || [])
    .filter(b => b.is_active !== false)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.id - b.id)

  // একটাই চালু শাখা থাকলে ট্যাব দেখানোর মানে নেই
  if (list.length < 2) return null

  return (
    <div style={{ background: 'white', padding: '8px 12px', borderBottom: '1px solid #fce7f3', overflowX: 'auto', whiteSpace: 'nowrap', WebkitOverflowScrolling: 'touch' }}>
      <div style={{ display: 'flex', gap: '8px', width: 'max-content', margin: '0 auto' }}>
        {list.map(b => {
          const on = String(b.id) === String(selectedId)
          return (
            <button
              key={b.id}
              onClick={() => onSelect(b)}
              aria-pressed={on}
              style={{ flexShrink: 0, padding: '7px 16px', borderRadius: '999px', border: on ? '1px solid ' + PINK : '1px solid #fbcfe8', background: on ? PINK : 'white', color: on ? 'white' : '#9d174d', fontSize: '14px', fontWeight: 600, cursor: 'pointer' }}
            >
              {b.tab_label || b.name_bn || b.name}
            </button>
          )
        })}
      </div>
    </div>
  )
}