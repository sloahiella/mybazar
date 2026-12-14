'use client'
import { useEffect } from 'react'

// সংখ্যার ঘরে ফোকাস থাকলে চাকা ঘোরালে মান বদলায়। তাই চাকা ঘুরলেই ফোকাস সরিয়ে দেওয়া হয়
// (পাতা স্ক্রল হয়, সংখ্যা বদলায় না)।
export default function NoWheelNumber() {
  useEffect(() => {
    const onWheel = () => {
      const a = document.activeElement as HTMLInputElement | null
      if (a && a.tagName === 'INPUT' && a.type === 'number') a.blur()
    }
    document.addEventListener('wheel', onWheel, { passive: true })
    return () => document.removeEventListener('wheel', onWheel)
  }, [])
  return null
}