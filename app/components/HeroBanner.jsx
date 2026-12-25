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

export default function HeroBanner({ branchName }) {
  const banners = BANNERS[branchName] || BANNERS.default;
  const count = banners.length;
  const [currentIndex, setCurrentIndex] = useState(0);

  // ট্যাব বদলালে প্রথম স্লাইড থেকে শুরু
  useEffect(() => {
    setCurrentIndex(0);
  }, [branchName]);

  // স্বয়ংক্রিয় স্লাইড: যেকোনো ভাবে স্লাইড বদলালেই ৯ সেকেন্ডের গণনা নতুন করে শুরু হয়,
  // তাই কাস্টমার অ্যারো চাপার পর সঙ্গে সঙ্গে আবার নিজে নিজে সরে যায় না
  useEffect(() => {
    if (count <= 1) return;
    const timer = setTimeout(() => {
      setCurrentIndex((i) => (i + 1) % count);
    }, 9000);
    return () => clearTimeout(timer);
  }, [currentIndex, count, branchName]);

  const go = (step) => setCurrentIndex((i) => (i + step + count) % count);

  // ট্যাব বদলের মুহূর্তে পুরনো সংখ্যা নতুন তালিকার বাইরে গেলে সামলানো
  const safeIndex = currentIndex < count ? currentIndex : 0;
  const current = banners[safeIndex] || banners[0];

  const arrowClass =
    'absolute top-1/2 transform -translate-y-1/2 z-10 flex items-center justify-center rounded-full ' +
    'h-8 w-8 md:h-10 md:w-10 bg-black/35 hover:bg-black/55 text-white text-2xl leading-none ' +
    'transition-colors select-none';

  return (
    <div className="w-full bg-white overflow-hidden box-border">
      <div className="w-full aspect-[11/5] md:aspect-[18/5] overflow-hidden bg-white relative group">
        <picture key={`${branchName}-${safeIndex}`}>
          {current.mobile && <source media="(max-width: 767px)" srcSet={current.mobile} />}
          <img
            src={current.desktop}
            alt={`Sohel Mart Banner ${safeIndex + 1}`}
            className="w-full h-full object-cover transition-opacity duration-700 ease-in-out"
            onError={(e) => {
              e.currentTarget.src = "https://jthdtmqrapnfmmmeuqsw.supabase.co/storage/v1/object/public/products/hero-banner.jpg.jpg";
            }}
          />
        </picture>

        {count > 1 && (
          <>
            <button
              onClick={() => go(-1)}
              aria-label="আগের ব্যানার"
              className={`${arrowClass} left-2 md:left-3`}
            >
              ‹
            </button>
            <button
              onClick={() => go(1)}
              aria-label="পরের ব্যানার"
              className={`${arrowClass} right-2 md:right-3`}
            >
              ›
            </button>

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