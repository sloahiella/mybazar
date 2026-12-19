import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
// @ts-ignore
import "./globals.css";
import Script from "next/script";
import NoWheelNumber from './components/NoWheelNumber'
import ProfileHost from './components/ProfileHost'
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const FACEBOOK_PAGE = 'https://www.facebook.com/Sohelmart.com55';

// ✅ ওয়েবসাইটের নাম এবং তথ্য
const FB_PIXEL_ID = '901141949500851';
export const metadata: Metadata = {
  title: "Sohelmart | মাই বাজার",
  description: "অনলাইনে কেনাকাটা করুন সহজেই",
  icons: {
    icon: "https://i.ibb.co.com/KjRBVJxC/logo.jpg",
    apple: "https://i.ibb.co.com/KjRBVJxC/logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn">
      <head>
        {/* 🛒 PWA & App Settings */}
        <link rel="icon" href="https://i.ibb.co.com/KjRBVJxC/logo.jpg" />
              <link rel="manifest" href="/manifest.json" />
        <Script id="fb-pixel" strategy="afterInteractive">
          {`
            if (location.hostname.indexOf('sohelmart.com') > -1) {
              !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${FB_PIXEL_ID}');
              if (!localStorage.getItem('role')) { fbq('track', 'PageView'); }
            }
          `}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Organization',
              name: 'Sohel Mart',
              alternateName: ['সোহেল মার্ট', 'Sohelmart'],
              url: 'https://sohelmart.com',
              logo: 'https://i.ibb.co.com/KjRBVJxC/logo.jpg',
              telephone: '+8801872149655',
              address: {
                '@type': 'PostalAddress',
                streetAddress: 'লালমোহন থানার মোড় ও করিমুন্নেছা হাফিজ মহিলা কলেজের মাঝামাঝি',
                addressLocality: 'Lalmohan',
                addressRegion: 'Bhola',
                addressCountry: 'BD',
              },
              sameAs: [FACEBOOK_PAGE].filter((u) => u.startsWith('https://')),
            }),
          }}
        />
                <Script id="capture-install-prompt" strategy="beforeInteractive">
          {`
            window.addEventListener('beforeinstallprompt', function(e) {
              e.preventDefault();
              window.__installPrompt = e;
              window.dispatchEvent(new Event('installPromptReady'));
            });
          `}
        </Script>
        <meta name="theme-color" content="#db2777" />
        <meta name="google-site-verification" content="BRcTy6WhGMh4Rz1jVP26FrGjxRHuxILqUgsXqCtKqaU" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover" />

        {/* 🛠️ Service Worker Registration (অ্যাপ হিসেবে চলার জন্য) */}
        <Script id="register-sw" strategy="afterInteractive">
          {`
            if ('serviceWorker' in navigator) {
              window.addEventListener('load', function() {
                navigator.serviceWorker.register('/sw.js').then(function(reg) {
                  console.log('সোহেল ভাই, আপনার অ্যাপ রেডি!');
                }).catch(function(err) {
                  console.log('সেটিংস একটু ভুল হয়েছে মনে হয়:', err);
                });
              });
            }
          `}
        </Script>

        {/* 🔔 OneSignal Push Notification (নোটিফিকেশন এর জন্য) */}
        <Script 
          src="https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js"
          defer
          strategy="afterInteractive"
        />
        {process.env.NODE_ENV === 'production' && (
<Script id="onesignal-init" strategy="afterInteractive">
          {`
            window.OneSignalDeferred = window.OneSignalDeferred || [];
            OneSignalDeferred.push(async function(OneSignal) {
              await OneSignal.init({
                appId: "e344b2ca-4a59-402c-a099-565a186b703a",
                notifyButton: {
                  enable: true,
                },
              });
            });
          `}
     </Script>)}

        {/* 📱 Facebook Browser Fix (ফেসবুক থেকে ইউজারের সুবিধা) */}
        <Script id="fix-font-size" strategy="afterInteractive">
          {`
            document.addEventListener('DOMContentLoaded', function() {
              if (navigator.userAgent.includes('FBAN') || navigator.userAgent.includes('FBAV') || navigator.userAgent.includes('Instagram')) {
                var meta = document.querySelector('meta[name="viewport"]');
                if (meta) {
                  meta.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, minimum-scale=1.0, user-scalable=no');
                }
              }
            });
          `}
        </Script>

        {/* 🎬 Microsoft Clarity (ইউজাররা কী দেখছে তা বোঝার জন্য) */}
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "wy7tt71xy3");
          `}
        </Script>

        {/* 📊 Google Analytics GA4 (রিপোর্ট দেখার জন্য) */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-587K38L62P"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-587K38L62P');
          `}
        </Script>
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <ProfileHost />
    <NoWheelNumber />
        {children}
      </body>
    </html>
  );
}