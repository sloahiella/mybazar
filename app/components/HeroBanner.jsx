'use client';
import { useState, useEffect } from 'react';

// প্রতিটা ট্যাবের স্লাইড আলাদা। চাবি = শাখার name (fashion, lalmohan, dhaka), এটা কখনও বদলাবেন না।
// desktop = ল্যাপটপের ছবি (1800x500), mobile = মোবাইলের ছবি (1760x800)
// mobile না দিলে ল্যাপটপের ছবিই মোবাইলে দেখাবে
// স্লাইড বাড়াতে একটা { desktop: "...", mobile: "..." } যোগ করুন, কমাতে একটা মুছুন
const SHARED = [
  {
    desktop: "https://i.ibb.co.com/JR3TMFfL/laptop-2.jpg",
    mobile: "https://i.ibb.co.com/zVz2rJP3/moile-2.jpg",
  },
  {
    desktop: "https://i.ibb.co.com/Z6dVLJQg/laptop-1.jpg",
    mobile: "https://i.ibb.co.com/21BLsSvk/mobile-1.jpg",
  },
];

const BANNERS = {
    fashion: [
   { desktop: "https://i.ibb.co.com/NnyC6YQk/LAPTOP-SIZ.jpg" }, // মোবাইলের ছবি বানালে এখানে mobile: "লিংক" যোগ করুন
    { desktop: "https://i.ibb.co.com/HwDW2Gr/Men-s-Pants.png" },
  ],
  lalmohan: SHARED, // মুদি ও সবজি ট্যাবের স্লাইড
  dhaka: [
    { desktop: "https://i.ibb.co.com/qFjVSXjd/Gadget.png" },
    { desktop: "https://i.ibb.co.com/sp4tSG4Y/44.webp" },

  ],
  default: SHARED, // অন্য কোনো শাখা বা শাখা বোঝা না গেলে
};
const HERO_FALLBACK = "https://jthdtmqrapnfmmmeuqsw.supabase.co/storage/v1/object/public/products/hero-banner.jpg.jpg";

// ছবি আগে থেকে নামানো: এই ডিভাইসে যে ছবিটা দেখাবে (মোবাইলে mobile, নইলে desktop) সেটাই নামে,
// তাই মোবাইলে অকারণে ল্যাপটপের বড় ছবি নামে না। সব ট্যাবের স্লাইডই নামে, চলতি ট্যাব আগে।
const preloaded = new Set();
const keepAlive = [];
function preloadUrl(url) {
  if (!url || preloaded.has(url)) return;
  preloaded.add(url);
  const img = new Image();
  img.src = url;
  keepAlive.push(img);
}
function preloadAll(firstName) {
  if (typeof window === 'undefined') return;
  const mobile = window.matchMedia('(max-width: 767px)').matches;
  const pick = (s) => (mobile ? s.mobile || s.desktop : s.desktop);
  (BANNERS[firstName] || BANNERS.default).forEach((s) => preloadUrl(pick(s)));
  Object.keys(BANNERS).forEach((k) => BANNERS[k].forEach((s) => preloadUrl(pick(s))));
}
// পাতা খোলার সঙ্গে সঙ্গে, শাখার তথ্য আসার আগেই নামানো শুরু
if (typeof window !== 'undefined') preloadAll();

export default function HeroBanner({ branchName }) {
  const banners = BANNERS[branchName] || BANNERS.default;
  const count = banners.length;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [failed, setFailed] = useState({});

  useEffect(() => {
    preloadAll(branchName);
  }, [branchName]);

  // ট্যাব বদলালে প্রথম স্লাইড থেকে শুরু
  useEffect(() => {
    setCurrentIndex(0);
  }, [branchName]);

  // স্বয়ংক্রিয় স্লাইড: যেকোনোভাবে স্লাইড বদলালে ৯ সেকেন্ডের গণনা নতুন করে শুরু
  useEffect(() => {
    if (count <= 1) return;
    const timer = setTimeout(() => {
      setCurrentIndex((i) => (i + 1) % count);
    }, 9000);
    return () => clearTimeout(timer);
  }, [currentIndex, count, branchName]);

  const go = (step) => setCurrentIndex((i) => (i + step + count) % count);
  const safeIndex = currentIndex < count ? currentIndex : 0;

  const arrowClass =
    'absolute top-1/2 transform -translate-y-1/2 z-10 flex items-center justify-center rounded-full ' +
    'h-8 w-8 md:h-10 md:w-10 bg-black/35 hover:bg-black/55 text-white text-2xl leading-none ' +
    'transition-colors select-none';

  return (
    <div className="w-full bg-[#2b091c] overflow-hidden box-border">
      {/* বক্সের মাপ ঠিক থাকে, ছবি আসার আগে গাঢ় রঙ দেখায়, সাদা নয় */}
      <div className="w-full aspect-[11/5] md:aspect-[18/5] overflow-hidden bg-[#2b091c] relative group">
        {banners.map((b, i) => {
          const k = `${branchName}:${i}`;
          const bad = !!failed[k];
          const active = i === safeIndex;
          return (
            <picture
              key={k}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${active ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            >
              {!bad && b.mobile && <source media="(max-width: 767px)" srcSet={b.mobile} />}
              <img
                src={bad ? HERO_FALLBACK : b.desktop}
                alt={`Sohel Mart Banner ${i + 1}`}
                loading="eager"
                className="w-full h-full object-cover"
                onError={() => setFailed((f) => (f[k] ? f : { ...f, [k]: true }))}
              />
            </picture>
          );
        })}

        {count > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="আগের ব্যানার" className={`${arrowClass} left-2 md:left-3`}>‹</button>
            <button onClick={() => go(1)} aria-label="পরের ব্যানার" className={`${arrowClass} right-2 md:right-3`}>›</button>

            <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 flex gap-1.5 z-10">
              {banners.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentIndex(index)}
                  aria-label={`ব্যানার ${index + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    safeIndex === index ? 'w-3.5 bg-pink-600' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}