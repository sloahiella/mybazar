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
  const [currentIndex, setCurrentIndex] = useState(0);

  // ট্যাব বদলালে প্রথম স্লাইড থেকে শুরু
  useEffect(() => {
    setCurrentIndex(0);
  }, [branchName]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % banners.length);
    }, 9000);
    return () => clearInterval(timer);
  }, [banners]);

  const current = banners[currentIndex] || banners[0];

  return (
    <div className="w-full bg-white overflow-hidden box-border">
      <div className="w-full aspect-[11/5] md:aspect-[18/5] overflow-hidden bg-white relative group">
        <picture key={`${branchName}-${currentIndex}`}>
          {current.mobile && <source media="(max-width: 767px)" srcSet={current.mobile} />}
          <img
            src={current.desktop}
            alt={`Sohel Mart Banner ${currentIndex + 1}`}
            className="w-full h-full object-cover transition-opacity duration-700 ease-in-out"
            onError={(e) => {
              e.currentTarget.src = "https://jthdtmqrapnfmmmeuqsw.supabase.co/storage/v1/object/public/products/hero-banner.jpg.jpg";
            }}
          />
        </picture>

        {banners.length > 1 && (
          <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 flex gap-1.5 z-10">
            {banners.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  currentIndex === index ? 'w-3.5 bg-pink-600' : 'w-1.5 bg-white/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}