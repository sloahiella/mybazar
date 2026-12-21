'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://jthdtmqrapnfmmmeuqsw.supabase.co',
  'sb_publishable_Eoh22VBAPMLBFnhyXMkq6Q_LqIbOw6J'
);

const districtUpazilas = {
  'ঢাকা': ['ধামরাই', 'দোহার', 'কেরানীগঞ্জ', 'নবাবগঞ্জ', 'সাভার', 'ঢাকা সদর'],
  'চট্টগ্রাম': ['আনোয়ারা', 'বাঁশখালী', 'বোয়ালখালী', 'চন্দনাইশ', 'ফটিকছড়ি', 'হাটহাজারী', 'কর্ণফুলী', 'লোহাগাড়া', 'মীরসরাই', 'পটিয়া', 'রাঙ্গুনিয়া', 'রাউজান', 'সন্দ্বীপ', 'সাতকানিয়া', 'সীতাকুণ্ড', 'চট্টগ্রাম সদর'],
  'রাজশাহী': ['বাঘা', 'বাগমারা', 'চারঘাট', 'দুর্গাপুর', 'গোদাগাড়ী', 'মোহনপুর', 'পবা', 'পুঠিয়া', 'তানোর', 'রাজশাহী সদর'],
  'খুলনা': ['বটিয়াঘাটা', 'দাকোপ', 'ডুমুরিয়া', 'ফুলতলা', 'কয়রা', 'পাইকগাছা', 'রূপসা', 'তেরখাদা', 'খুলনা সদর'],
  'বরিশাল': ['আগৈলঝাড়া', 'বাকেরগঞ্জ', 'বানারীপাড়া', 'গৌরনদী', 'হিজলা', 'মেহেন্দিগঞ্জ', 'মুলাদী', 'উজিরপুর', 'বরিশাল সদর'],
  'সিলেট': ['বালাগঞ্জ', 'বিয়ানীবাজার', 'বিশ্বনাথ', 'কোম্পানিগঞ্জ', 'ফেঞ্চুগঞ্জ', 'গোলাপগঞ্জ', 'গোয়াইনঘাট', 'জৈন্তাপুর', 'কানাইঘাট', 'ওসমানীনগর', 'সিলেট সদর', 'জকিগঞ্জ', 'দক্ষিণ সুরমা'],
  'রংপুর': ['বদরগঞ্জ', 'গঙ্গাচড়া', 'কাউনিয়া', 'মিঠাপুকুর', 'পীরগঞ্জ', 'পীরগাছা', 'তারাগঞ্জ', 'রংপুর সদর'],
  'ময়মনসিংহ': ['ভালুকা', 'ধোবাউড়া', 'ফুলবাড়িয়া', 'গফরগাঁও', 'গৌরীপুর', 'হালুয়াঘাট', 'ঈশ্বরগঞ্জ', 'মুক্তাগাছা', 'নান্দাইল', 'ফুলপুর', 'তারাকান্দা', 'ত্রিশাল', 'ময়মনসিংহ সদর'],
  'কুমিল্লা': ['বরুড়া', 'ব্রাহ্মণপাড়া', 'বুড়িচং', 'চান্দিনা', 'চৌদ্দগ্রাম', 'দাউদকান্দি', 'দেবীদ্বার', 'হোমনা', 'লাকসাম', 'লালমাই', 'মেঘনা', 'মনোহরগঞ্জ', 'মুরাদনগর', 'নাঙ্গলকোট', 'তিতাস', 'কুমিল্লা সদর'],
  'ফেনী': ['ছাগলনাইয়া', 'দাগনভূঞা', 'ফুলগাজী', 'পরশুরাম', 'সোনাগাজী', 'ফেনী সদর'],
  'ব্রাহ্মণবাড়িয়া': ['আখাউড়া', 'বাঞ্ছারামপুর', 'বিজয়নগর', 'কসবা', 'নাসিরনগর', 'নবীনগর', 'সরাইল', 'ব্রাহ্মণবাড়িয়া সদর'],
  'রাঙ্গামাটি': ['বাঘাইছড়ি', 'বরকল', 'বিলাইছড়ি', 'জুরাছড়ি', 'কাউখালী', 'কাপ্তাই', 'লংগদু', 'নানিয়ারচর', 'রাজস্থলী', 'রাঙ্গামাটি সদর'],
  'নোয়াখালী': ['বেগমগঞ্জ', 'চাটখিল', 'কোম্পানিগঞ্জ', 'হাতিয়া', 'কবিরহাট', 'সেনবাগ', 'সোনাইমুড়ি', 'সুবর্ণচর', 'নোয়াখালী সদর'],
  'চাঁদপুর': ['ফরিদগঞ্জ', 'হাইমচর', 'হাজীগঞ্জ', 'কচুয়া', 'মতলব উত্তর', 'মতলব দক্ষিণ', 'শাহরাস্তি', 'চাঁদপুর সদর'],
  'লক্ষ্মীপুর': ['কমলনগর', 'লক্ষ্মীপুর সদর', 'রামগঞ্জ', 'রামগতি', 'রায়পুর'],
  'কক্সবাজার': ['চকরিয়া', 'কুতুবদিয়া', 'মহেশখালী', 'পেকুয়া', 'রামু', 'টেকনাফ', 'উখিয়া', 'কক্সবাজার সদর'],
  'খাগড়াছড়ি': ['দিঘিনালা', 'গুইমারা', 'খাগড়াছড়ি সদর', 'লক্ষ্মীছড়ি', 'মাটিরাঙ্গা', 'মানিকছড়ি', 'মহালছড়ি', 'পানছড়ি', 'রামগড়'],
  'বান্দরবান': ['আলীকদম', 'বান্দরবান সদর', 'লামা', 'নাইক্ষ্যংছড়ি', 'রোয়াংছড়ি', 'রুমা', 'থানচি'],
  'নরসিংদী': ['বেলাব', 'মনোহরদী', 'নরসিংদী সদর', 'পলাশ', 'রায়পুরা', 'শিবপুর'],
  'গাজীপুর': ['কালিয়াকৈর', 'কালীগঞ্জ', 'কাপাসিয়া', 'গাজীপুর সদর', 'শ্রীপুর', 'টঙ্গী'],
  'শরীয়তপুর': ['ভেদরগঞ্জ', 'ডামুড্যা', 'গোসাইরহাট', 'জাজিরা', 'নড়িয়া', 'শরীয়তপুর সদর'],
  'নারায়ণগঞ্জ': ['আড়াইহাজার', 'বন্দর', 'নারায়ণগঞ্জ সদর', 'রূপগঞ্জ', 'সোনারগাঁ'],
  'টাঙ্গাইল': ['বাসাইল', 'ভূঞাপুর', 'দেলদুয়ার', 'ধনবাড়ী', 'ঘাটাইল', 'গোপালপুর', 'কালিহাতী', 'মধুপুর', 'মির্জাপুর', 'নাগরপুর', 'সখিপুর', 'টাঙ্গাইল সদর'],
  'কিশোরগঞ্জ': ['অষ্টগ্রাম', 'বাজিতপুর', 'ভৈরব', 'হোসেনপুর', 'ইটনা', 'করিমগঞ্জ', 'কটিয়াদী', 'কিশোরগঞ্জ সদর', 'কুলিয়ারচর', 'মিঠামইন', 'নিকলী', 'পাকুন্দিয়া', 'তাড়াইল'],
  'মানিকগঞ্জ': ['দৌলতপুর', 'ঘিওর', 'হরিরামপুর', 'মানিকগঞ্জ সদর', 'সাটুরিয়া', 'শিবালয়', 'সিঙ্গাইর'],
  'মুন্সিগঞ্জ': ['গজারিয়া', 'লৌহজং', 'মুন্সিগঞ্জ সদর', 'শ্রীনগর', 'সিরাজদিখান', 'টঙ্গিবাড়ী'],
  'রাজবাড়ী': ['বালিয়াকান্দি', 'গোয়ালন্দ', 'কালুখালী', 'পাংশা', 'রাজবাড়ী সদর'],
  'মাদারীপুর': ['কালকিনি', 'মাদারীপুর সদর', 'রাজৈর', 'শিবচর'],
  'গোপালগঞ্জ': ['কাশিয়ানী', 'কোটালীপাড়া', 'মুকসুদপুর', 'গোপালগঞ্জ সদর', 'টুঙ্গিপাড়া'],
  'ফরিদপুর': ['আলফাডাঙ্গা', 'ভাঙ্গা', 'বোয়ালমারী', 'চরভদ্রাসন', 'ফরিদপুর সদর', 'মধুখালী', 'নগরকান্দা', 'সালথা'],
  'পঞ্চগড়': ['আটোয়ারী', 'বোদা', 'দেবীগঞ্জ', 'পঞ্চগড় সদর', 'তেতুলিয়া'],
  'দিনাজপুর': ['বিরামপুর', 'বিরল', 'বোচাগঞ্জ', 'চিরিরবন্দর', 'ফুলবাড়ী', 'ঘোড়াঘাট', 'হাকিমপুর', 'খানসামা', 'দিনাজপুর সদর', 'নবাবগঞ্জ', 'পার্বতীপুর', 'কাহারোল'],
  'লালমনিরহাট': ['আদিতমারী', 'হাতীবান্ধা', 'কালীগঞ্জ', 'লালমনিরহাট সদর', 'পাটগ্রাম'],
  'নীলফামারী': ['ডিমলা', 'ডোমার', 'জলঢাকা', 'কিশোরগঞ্জ', 'নীলফামারী সদর', 'সৈয়দপুর'],
  'গাইবান্ধা': ['ফুলছড়ি', 'গাইবান্ধা সদর', 'গোবিন্দগঞ্জ', 'পলাশবাড়ী', 'সাদুল্লাপুর', 'সাঘাটা', 'সুন্দরগঞ্জ'],
  'ঠাকুরগাঁও': ['বালিয়াডাঙ্গী', 'হরিপুর', 'পীরগঞ্জ', 'রাণীশংকৈল', 'ঠাকুরগাঁও সদর'],
  'কুড়িগ্রাম': ['ভূরুঙ্গামারী', 'চর রাজিবপুর', 'চিলমারী', 'ফুলবাড়ী', 'কুড়িগ্রাম সদর', 'নাগেশ্বরী', 'রাজারহাট', 'রৌমারী', 'উলিপুর'],
  'সিরাজগঞ্জ': ['বেলকুচি', 'চৌহালী', 'কামারখন্দ', 'কাজীপুর', 'রায়গঞ্জ', 'শাহজাদপুর', 'সিরাজগঞ্জ সদর', 'তাড়াশ', 'উল্লাপাড়া'],
  'পাবনা': ['আটঘরিয়া', 'বেড়া', 'ভাঙ্গুড়া', 'চাটমোহর', 'ফরিদপুর', 'ঈশ্বরদী', 'পাবনা সদর', 'সাঁথিয়া', 'সুজানগর'],
  'বগুড়া': ['আদমদীঘি', 'বগুড়া সদর', 'ধুনট', 'দুপচাঁচিয়া', 'গাবতলী', 'কাহালু', 'নন্দীগ্রাম', 'সারিয়াকান্দি', 'শাজাহানপুর', 'শেরপুর', 'শিবগঞ্জ', 'সোনাতলা'],
  'নাটোর': ['বাগাতিপাড়া', 'বড়াইগ্রাম', 'গুরুদাসপুর', 'লালপুর', 'নাটোর সদর', 'সিংড়া'],
  'জয়পুরহাট': ['আক্কেলপুর', 'কালাই', 'ক্ষেতলাল', 'পাঁচবিবি', 'জয়পুরহাট সদর'],
  'চাঁপাইনবাবগঞ্জ': ['ভোলাহাট', 'গোমস্তাপুর', 'নাচোল', 'চাঁপাইনবাবগঞ্জ সদর', 'শিবগঞ্জ'],
  'নওগাঁ': ['আত্রাই', 'বদলগাছী', 'ধামইরহাট', 'মহাদেবপুর', 'মান্দা', 'নিয়ামতপুর', 'নওগাঁ সদর', 'পত্নীতলা', 'পোরশা', 'রাণীনগর', 'সাপাহার'],
  'যশোর': ['অভয়নগর', 'বাঘারপাড়া', 'চৌগাছা', 'ঝিকরগাছা', 'কেশবপুর', 'মণিরামপুর', 'শার্শা', 'যশোর সদর'],
  'সাতক্ষীরা': ['আশাশুনি', 'দেবহাটা', 'কালীগঞ্জ', 'কলারোয়া', 'সাতক্ষীরা সদর', 'শ্যামনগর', 'তালা'],
  'মেহেরপুর': ['গাংনী', 'মুজিবনগর', 'মেহেরপুর সদর'],
  'নড়াইল': ['কালিয়া', 'লোহাগড়া', 'নড়াইল সদর'],
  'চুয়াডাঙ্গা': ['আলমডাঙ্গা', 'চুয়াডাঙ্গা সদর', 'দামুড়হুদা', 'জীবননগর'],
  'কুষ্টিয়া': ['ভেড়ামারা', 'দৌলতপুর', 'কুমারখালী', 'কুষ্টিয়া সদর', 'মিরপুর', 'খোকসা'],
  'মাগুরা': ['মহম্মদপুর', 'মাগুরা সদর', 'শালিখা', 'শ্রীপুর'],
  'বাগেরহাট': ['বাগেরহাট সদর', 'চিতলমারী', 'ফকিরহাট', 'কচুয়া', 'মোংলা', 'মোরেলগঞ্জ', 'মোল্লাহাট', 'রামপাল', 'শরণখোলা'],
  'ঝিনাইদহ': ['হরিণাকুণ্ডু', 'ঝিনাইদহ সদর', 'কালীগঞ্জ', 'কোটচাঁদপুর', 'মহেশপুর', 'শৈলকুপা'],
  'ঝালকাঠি': ['ঝালকাঠি সদর', 'কাঁঠালিয়া', 'নলছিটি', 'রাজাপুর'],
  'পটুয়াখালী': ['বাউফল', 'দশমিনা', 'গলাচিপা', 'কলাপাড়া', 'মির্জাগঞ্জ', 'পটুয়াখালী সদর', 'রাঙ্গাবালী'],
  'পিরোজপুর': ['ভাণ্ডারিয়া', 'কাউখালী', 'মঠবাড়িয়া', 'নাজিরপুর', 'নেছারাবাদ', 'পিরোজপুর সদর', 'জিয়ানগর'],
  'ভোলা': ['বোরহানউদ্দিন', 'চরফ্যাশন', 'দৌলতখান', 'লালমোহন', 'মনপুরা', 'তজুমদ্দিন', 'ভোলা সদর'],
  'বরগুনা': ['আমতলী', 'বামনা', 'বরগুনা সদর', 'বেতাগী', 'পাথরঘাটা', 'তালতলী'],
  'মৌলভীবাজার': ['বড়লেখা', 'জুড়ী', 'কমলগঞ্জ', 'কুলাউড়া', 'মৌলভীবাজার সদর', 'রাজনগর', 'শ্রীমঙ্গল'],
  'হবিগঞ্জ': ['আজমিরীগঞ্জ', 'বাহুবল', 'বানিয়াচং', 'চুনারুঘাট', 'হবিগঞ্জ সদর', 'লাখাই', 'মাধবপুর', 'নবীগঞ্জ'],
  'সুনামগঞ্জ': ['বিশ্বম্ভরপুর', 'ছাতক', 'দিরাই', 'দোয়ারাবাজার', 'জগন্নাথপুর', 'জামালগঞ্জ', 'সুনামগঞ্জ সদর', 'শাল্লা', 'তাহিরপুর', 'ধর্মপাশা', 'মধ্যনগর'],
  'নেত্রকোনা': ['আটপাড়া', 'বারহাট্টা', 'দুর্গাপুর', 'খালিয়াজুরী', 'কলমাকান্দা', 'কেন্দুয়া', 'মদন', 'মোহনগঞ্জ', 'নেত্রকোনা সদর', 'পূর্বধলা'],
  'জামালপুর': ['বকশীগঞ্জ', 'দেওয়ানগঞ্জ', 'ইসলামপুর', 'জামালপুর সদর', 'মাদারগঞ্জ', 'মেলান্দহ', 'সরিষাবাড়ী'],
  'শেরপুর': ['ঝিনাইগাতী', 'নকলা', 'নালিতাবাড়ী', 'শেরপুর সদর', 'শ্রীবরদী'],
};
// 👑 জেলার ইংরেজি নাম - বাংলা বা ইংরেজি দুটো দিয়েই সার্চ করা যাবে
const districtEnNames = {
  'ঢাকা': 'Dhaka', 'চট্টগ্রাম': 'Chattogram', 'রাজশাহী': 'Rajshahi', 'খুলনা': 'Khulna',
  'বরিশাল': 'Barishal', 'সিলেট': 'Sylhet', 'রংপুর': 'Rangpur', 'ময়মনসিংহ': 'Mymensingh',
  'কুমিল্লা': 'Cumilla', 'ফেনী': 'Feni', 'ব্রাহ্মণবাড়িয়া': 'Brahmanbaria', 'রাঙ্গামাটি': 'Rangamati',
  'নোয়াখালী': 'Noakhali', 'চাঁদপুর': 'Chandpur', 'লক্ষ্মীপুর': 'Lakshmipur', 'কক্সবাজার': 'Cox\'s Bazar',
  'খাগড়াছড়ি': 'Khagrachhari', 'বান্দরবান': 'Bandarban', 'নরসিংদী': 'Narsingdi', 'গাজীপুর': 'Gazipur',
  'শরীয়তপুর': 'Shariatpur', 'নারায়ণগঞ্জ': 'Narayanganj', 'টাঙ্গাইল': 'Tangail', 'কিশোরগঞ্জ': 'Kishoreganj',
  'মানিকগঞ্জ': 'Manikganj', 'মুন্সিগঞ্জ': 'Munshiganj', 'রাজবাড়ী': 'Rajbari', 'মাদারীপুর': 'Madaripur',
  'গোপালগঞ্জ': 'Gopalganj', 'ফরিদপুর': 'Faridpur', 'পঞ্চগড়': 'Panchagarh', 'দিনাজপুর': 'Dinajpur',
  'লালমনিরহাট': 'Lalmonirhat', 'নীলফামারী': 'Nilphamari', 'গাইবান্ধা': 'Gaibandha', 'ঠাকুরগাঁও': 'Thakurgaon',
  'কুড়িগ্রাম': 'Kurigram', 'সিরাজগঞ্জ': 'Sirajganj', 'পাবনা': 'Pabna', 'বগুড়া': 'Bogura',
  'নাটোর': 'Natore', 'জয়পুরহাট': 'Joypurhat', 'চাঁপাইনবাবগঞ্জ': 'Chapainawabganj', 'নওগাঁ': 'Naogaon',
  'যশোর': 'Jashore', 'সাতক্ষীরা': 'Satkhira', 'মেহেরপুর': 'Meherpur', 'নড়াইল': 'Narail',
  'চুয়াডাঙ্গা': 'Chuadanga', 'কুষ্টিয়া': 'Kushtia', 'মাগুরা': 'Magura', 'বাগেরহাট': 'Bagerhat',
  'ঝিনাইদহ': 'Jhenaidah', 'ঝালকাঠি': 'Jhalokati', 'পটুয়াখালী': 'Patuakhali', 'পিরোজপুর': 'Pirojpur',
  'ভোলা': 'Bhola', 'বরগুনা': 'Barguna', 'মৌলভীবাজার': 'Moulvibazar', 'হবিগঞ্জ': 'Habiganj',
  'সুনামগঞ্জ': 'Sunamganj', 'নেত্রকোনা': 'Netrokona', 'জামালপুর': 'Jamalpur', 'শেরপুর': 'Sherpur',
};

const districtEntries = Object.keys(districtUpazilas).map(d => ({ bn: d, en: districtEnNames[d] || d }));
// 👑 উপজেলার ইংরেজি নাম - জেলা নির্বিশেষে একটা ফ্ল্যাট ডিকশনারি
const upazilaEnNames = {
  'ধামরাই': 'Dhamrai', 'দোহার': 'Dohar', 'কেরানীগঞ্জ': 'Keraniganj', 'নবাবগঞ্জ': 'Nawabganj', 'সাভার': 'Savar', 'ঢাকা সদর': 'Dhaka Sadar',
  'আনোয়ারা': 'Anwara', 'বাঁশখালী': 'Banshkhali', 'বোয়ালখালী': 'Boalkhali', 'চন্দনাইশ': 'Chandanaish', 'ফটিকছড়ি': 'Fatikchhari', 'হাটহাজারী': 'Hathazari', 'কর্ণফুলী': 'Karnaphuli', 'লোহাগাড়া': 'Lohagara', 'মীরসরাই': 'Mirsharai', 'পটিয়া': 'Patiya', 'রাঙ্গুনিয়া': 'Rangunia', 'রাউজান': 'Raozan', 'সন্দ্বীপ': 'Sandwip', 'সাতকানিয়া': 'Satkania', 'সীতাকুণ্ড': 'Sitakunda', 'চট্টগ্রাম সদর': 'Chattogram Sadar',
  'বাঘা': 'Bagha', 'বাগমারা': 'Bagmara', 'চারঘাট': 'Charghat', 'দুর্গাপুর': 'Durgapur', 'গোদাগাড়ী': 'Godagari', 'মোহনপুর': 'Mohanpur', 'পবা': 'Paba', 'পুঠিয়া': 'Puthia', 'তানোর': 'Tanore', 'রাজশাহী সদর': 'Rajshahi Sadar',
  'বটিয়াঘাটা': 'Batiaghata', 'দাকোপ': 'Dacope', 'ডুমুরিয়া': 'Dumuria', 'ফুলতলা': 'Fultala', 'কয়রা': 'Koyra', 'পাইকগাছা': 'Paikgachha', 'রূপসা': 'Rupsa', 'তেরখাদা': 'Terokhada', 'খুলনা সদর': 'Khulna Sadar',
  'আগৈলঝাড়া': 'Agailjhara', 'বাকেরগঞ্জ': 'Bakerganj', 'বানারীপাড়া': 'Banaripara', 'গৌরনদী': 'Gournadi', 'হিজলা': 'Hizla', 'মেহেন্দিগঞ্জ': 'Mehendiganj', 'মুলাদী': 'Muladi', 'উজিরপুর': 'Uzirpur', 'বরিশাল সদর': 'Barishal Sadar',
  'বালাগঞ্জ': 'Balaganj', 'বিয়ানীবাজার': 'Bianibazar', 'বিশ্বনাথ': 'Bishwanath', 'কোম্পানিগঞ্জ': 'Companiganj', 'ফেঞ্চুগঞ্জ': 'Fenchuganj', 'গোলাপগঞ্জ': 'Golapganj', 'গোয়াইনঘাট': 'Gowainghat', 'জৈন্তাপুর': 'Jaintiapur', 'কানাইঘাট': 'Kanaighat', 'ওসমানীনগর': 'Osmaninagar', 'সিলেট সদর': 'Sylhet Sadar', 'জকিগঞ্জ': 'Zakiganj', 'দক্ষিণ সুরমা': 'Dakshin Surma',
  'বদরগঞ্জ': 'Badarganj', 'গঙ্গাচড়া': 'Gangachara', 'কাউনিয়া': 'Kaunia', 'মিঠাপুকুর': 'Mithapukur', 'পীরগঞ্জ': 'Pirganj', 'পীরগাছা': 'Pirgachha', 'তারাগঞ্জ': 'Taraganj', 'রংপুর সদর': 'Rangpur Sadar',
  'ভালুকা': 'Bhaluka', 'ধোবাউড়া': 'Dhobaura', 'ফুলবাড়িয়া': 'Fulbaria', 'গফরগাঁও': 'Gafargaon', 'গৌরীপুর': 'Gouripur', 'হালুয়াঘাট': 'Haluaghat', 'ঈশ্বরগঞ্জ': 'Ishwarganj', 'মুক্তাগাছা': 'Muktagachha', 'নান্দাইল': 'Nandail', 'ফুলপুর': 'Phulpur', 'তারাকান্দা': 'Tarakanda', 'ত্রিশাল': 'Trishal', 'ময়মনসিংহ সদর': 'Mymensingh Sadar',
  'বরুড়া': 'Barura', 'ব্রাহ্মণপাড়া': 'Brahmanpara', 'বুড়িচং': 'Burichang', 'চান্দিনা': 'Chandina', 'চৌদ্দগ্রাম': 'Chauddagram', 'দাউদকান্দি': 'Daudkandi', 'দেবীদ্বার': 'Debidwar', 'হোমনা': 'Homna', 'লাকসাম': 'Laksam', 'লালমাই': 'Lalmai', 'মেঘনা': 'Meghna', 'মনোহরগঞ্জ': 'Manoharganj', 'মুরাদনগর': 'Muradnagar', 'নাঙ্গলকোট': 'Nangalkot', 'তিতাস': 'Titas', 'কুমিল্লা সদর': 'Cumilla Sadar',
  'ছাগলনাইয়া': 'Chhagalnaiya', 'দাগনভূঞা': 'Daganbhuiyan', 'ফুলগাজী': 'Fulgazi', 'পরশুরাম': 'Parshuram', 'সোনাগাজী': 'Sonagazi', 'ফেনী সদর': 'Feni Sadar',
  'আখাউড়া': 'Akhaura', 'বাঞ্ছারামপুর': 'Bancharampur', 'বিজয়নগর': 'Bijoynagar', 'কসবা': 'Kasba', 'নাসিরনগর': 'Nasirnagar', 'নবীনগর': 'Nabinagar', 'সরাইল': 'Sarail', 'ব্রাহ্মণবাড়িয়া সদর': 'Brahmanbaria Sadar',
  'বাঘাইছড়ি': 'Baghaichhari', 'বরকল': 'Barkal', 'বিলাইছড়ি': 'Bilaichhari', 'জুরাছড়ি': 'Juraichhari', 'কাউখালী': 'Kaukhali', 'কাপ্তাই': 'Kaptai', 'লংগদু': 'Langadu', 'নানিয়ারচর': 'Naniarchar', 'রাজস্থলী': 'Rajasthali', 'রাঙ্গামাটি সদর': 'Rangamati Sadar',
  'বেগমগঞ্জ': 'Begumganj', 'চাটখিল': 'Chatkhil', 'হাতিয়া': 'Hatiya', 'কবিরহাট': 'Kabirhat', 'সেনবাগ': 'Senbagh', 'সোনাইমুড়ি': 'Sonaimuri', 'সুবর্ণচর': 'Subarnachar', 'নোয়াখালী সদর': 'Noakhali Sadar',
  'ফরিদগঞ্জ': 'Faridganj', 'হাইমচর': 'Haimchar', 'হাজীগঞ্জ': 'Hajiganj', 'কচুয়া': 'Kachua', 'মতলব উত্তর': 'Matlab Uttar', 'মতলব দক্ষিণ': 'Matlab Dakshin', 'শাহরাস্তি': 'Shahrasti', 'চাঁদপুর সদর': 'Chandpur Sadar',
  'কমলনগর': 'Kamalnagar', 'লক্ষ্মীপুর সদর': 'Lakshmipur Sadar', 'রামগঞ্জ': 'Ramganj', 'রামগতি': 'Ramgati', 'রায়পুর': 'Raipur',
  'চকরিয়া': 'Chakaria', 'কুতুবদিয়া': 'Kutubdia', 'মহেশখালী': 'Maheshkhali', 'পেকুয়া': 'Pekua', 'রামু': 'Ramu', 'টেকনাফ': 'Teknaf', 'উখিয়া': 'Ukhia', 'কক্সবাজার সদর': "Cox's Bazar Sadar",
  'দিঘিনালা': 'Dighinala', 'গুইমারা': 'Guimara', 'খাগড়াছড়ি সদর': 'Khagrachhari Sadar', 'লক্ষ্মীছড়ি': 'Lakshmichhari', 'মাটিরাঙ্গা': 'Matiranga', 'মানিকছড়ি': 'Manikchhari', 'মহালছড়ি': 'Mahalchhari', 'পানছড়ি': 'Panchhari', 'রামগড়': 'Ramgarh',
  'আলীকদম': 'Alikadam', 'বান্দরবান সদর': 'Bandarban Sadar', 'লামা': 'Lama', 'নাইক্ষ্যংছড়ি': 'Naikhongchhari', 'রোয়াংছড়ি': 'Rowangchhari', 'রুমা': 'Ruma', 'থানচি': 'Thanchi',
  'বেলাব': 'Belabo', 'মনোহরদী': 'Monohardi', 'নরসিংদী সদর': 'Narsingdi Sadar', 'পলাশ': 'Palash', 'রায়পুরা': 'Raipura', 'শিবপুর': 'Shibpur',
  'কালিয়াকৈর': 'Kaliakair', 'কালীগঞ্জ': 'Kaliganj', 'কাপাসিয়া': 'Kapasia', 'গাজীপুর সদর': 'Gazipur Sadar', 'শ্রীপুর': 'Sreepur', 'টঙ্গী': 'Tongi',
  'ভেদরগঞ্জ': 'Bhedarganj', 'ডামুড্যা': 'Damudya', 'গোসাইরহাট': 'Gosairhat', 'জাজিরা': 'Zajira', 'নড়িয়া': 'Naria', 'শরীয়তপুর সদর': 'Shariatpur Sadar',
  'আড়াইহাজার': 'Araihazar', 'বন্দর': 'Bandar', 'নারায়ণগঞ্জ সদর': 'Narayanganj Sadar', 'রূপগঞ্জ': 'Rupganj', 'সোনারগাঁ': 'Sonargaon',
  'বাসাইল': 'Basail', 'ভূঞাপুর': 'Bhuapur', 'দেলদুয়ার': 'Delduar', 'ধনবাড়ী': 'Dhanbari', 'ঘাটাইল': 'Ghatail', 'গোপালপুর': 'Gopalpur', 'কালিহাতী': 'Kalihati', 'মধুপুর': 'Madhupur', 'মির্জাপুর': 'Mirzapur', 'নাগরপুর': 'Nagarpur', 'সখিপুর': 'Sakhipur', 'টাঙ্গাইল সদর': 'Tangail Sadar',
  'অষ্টগ্রাম': 'Austagram', 'বাজিতপুর': 'Bajitpur', 'ভৈরব': 'Bhairab', 'হোসেনপুর': 'Hossainpur', 'ইটনা': 'Itna', 'করিমগঞ্জ': 'Karimganj', 'কটিয়াদী': 'Kotiadi', 'কিশোরগঞ্জ সদর': 'Kishoreganj Sadar', 'কুলিয়ারচর': 'Kuliarchar', 'মিঠামইন': 'Mithamain', 'নিকলী': 'Nikli', 'পাকুন্দিয়া': 'Pakundia', 'তাড়াইল': 'Tarail',
  'দৌলতপুর': 'Daulatpur', 'ঘিওর': 'Ghior', 'হরিরামপুর': 'Harirampur', 'মানিকগঞ্জ সদর': 'Manikganj Sadar', 'সাটুরিয়া': 'Saturia', 'শিবালয়': 'Shibalaya', 'সিঙ্গাইর': 'Singair',
  'গজারিয়া': 'Gazaria', 'লৌহজং': 'Lohajang', 'মুন্সিগঞ্জ সদর': 'Munshiganj Sadar', 'শ্রীনগর': 'Sreenagar', 'সিরাজদিখান': 'Sirajdikhan', 'টঙ্গিবাড়ী': 'Tongibari',
  'বালিয়াকান্দি': 'Baliakandi', 'গোয়ালন্দ': 'Goalanda', 'কালুখালী': 'Kalukhali', 'পাংশা': 'Pangsha', 'রাজবাড়ী সদর': 'Rajbari Sadar',
  'কালকিনি': 'Kalkini', 'মাদারীপুর সদর': 'Madaripur Sadar', 'রাজৈর': 'Rajoir', 'শিবচর': 'Shibchar',
  'কাশিয়ানী': 'Kashiani', 'কোটালীপাড়া': 'Kotalipara', 'মুকসুদপুর': 'Muksudpur', 'গোপালগঞ্জ সদর': 'Gopalganj Sadar', 'টুঙ্গিপাড়া': 'Tungipara',
  'আলফাডাঙ্গা': 'Alfadanga', 'ভাঙ্গা': 'Bhanga', 'বোয়ালমারী': 'Boalmari', 'চরভদ্রাসন': 'Charbhadrasan', 'ফরিদপুর সদর': 'Faridpur Sadar', 'মধুখালী': 'Madhukhali', 'নগরকান্দা': 'Nagarkanda', 'সালথা': 'Saltha',
  'আটোয়ারী': 'Atwari', 'বোদা': 'Boda', 'দেবীগঞ্জ': 'Debiganj', 'পঞ্চগড় সদর': 'Panchagarh Sadar', 'তেতুলিয়া': 'Tetulia',
  'বিরামপুর': 'Birampur', 'বিরল': 'Birol', 'বোচাগঞ্জ': 'Bochaganj', 'চিরিরবন্দর': 'Chirirbandar', 'ফুলবাড়ী': 'Phulbari', 'ঘোড়াঘাট': 'Ghoraghat', 'হাকিমপুর': 'Hakimpur', 'খানসামা': 'Khansama', 'দিনাজপুর সদর': 'Dinajpur Sadar', 'কাহারোল': 'Kaharole',
  'আদিতমারী': 'Aditmari', 'হাতীবান্ধা': 'Hatibandha', 'লালমনিরহাট সদর': 'Lalmonirhat Sadar', 'পাটগ্রাম': 'Patgram',
  'ডিমলা': 'Dimla', 'ডোমার': 'Domar', 'জলঢাকা': 'Jaldhaka', 'কিশোরগঞ্জ (নীলফামারী)': 'Kishoreganj', 'নীলফামারী সদর': 'Nilphamari Sadar', 'সৈয়দপুর': 'Saidpur',
  'ফুলছড়ি': 'Fulchhari', 'গাইবান্ধা সদর': 'Gaibandha Sadar', 'গোবিন্দগঞ্জ': 'Gobindaganj', 'পলাশবাড়ী': 'Palashbari', 'সাদুল্লাপুর': 'Sadullapur', 'সাঘাটা': 'Saghata', 'সুন্দরগঞ্জ': 'Sundarganj',
  'বালিয়াডাঙ্গী': 'Baliadangi', 'হরিপুর': 'Haripur', 'ঠাকুরগাঁও সদর': 'Thakurgaon Sadar', 'রাণীশংকৈল': 'Ranisankail',
  'ভূরুঙ্গামারী': 'Bhurungamari', 'চর রাজিবপুর': 'Char Rajibpur', 'চিলমারী': 'Chilmari', 'কুড়িগ্রাম সদর': 'Kurigram Sadar', 'নাগেশ্বরী': 'Nageshwari', 'রাজারহাট': 'Rajarhat', 'রৌমারী': 'Roumari', 'উলিপুর': 'Ulipur',
  'বেলকুচি': 'Belkuchi', 'চৌহালী': 'Chauhali', 'কামারখন্দ': 'Kamarkhanda', 'কাজীপুর': 'Kazipur', 'রায়গঞ্জ': 'Raiganj', 'শাহজাদপুর': 'Shahjadpur', 'সিরাজগঞ্জ সদর': 'Sirajganj Sadar', 'তাড়াশ': 'Tarash', 'উল্লাপাড়া': 'Ullapara',
  'আটঘরিয়া': 'Atghoria', 'বেড়া': 'Bera', 'ভাঙ্গুড়া': 'Bhangura', 'চাটমোহর': 'Chatmohar', 'ফরিদপুর (পাবনা)': 'Faridpur', 'ঈশ্বরদী': 'Ishwardi', 'পাবনা সদর': 'Pabna Sadar', 'সাঁথিয়া': 'Santhia', 'সুজানগর': 'Sujanagar',
  'আদমদীঘি': 'Adamdighi', 'বগুড়া সদর': 'Bogura Sadar', 'ধুনট': 'Dhunat', 'দুপচাঁচিয়া': 'Dupchanchia', 'গাবতলী': 'Gabtali', 'কাহালু': 'Kahaloo', 'নন্দীগ্রাম': 'Nandigram', 'সারিয়াকান্দি': 'Sariakandi', 'শাজাহানপুর': 'Shajahanpur', 'শেরপুর (বগুড়া)': 'Sherpur', 'শিবগঞ্জ (বগুড়া)': 'Shibganj', 'সোনাতলা': 'Sonatola',
  'বাগাতিপাড়া': 'Bagatipara', 'বড়াইগ্রাম': 'Baraigram', 'গুরুদাসপুর': 'Gurudaspur', 'লালপুর': 'Lalpur', 'নাটোর সদর': 'Natore Sadar', 'সিংড়া': 'Singra',
  'আক্কেলপুর': 'Akkelpur', 'কালাই': 'Kalai', 'ক্ষেতলাল': 'Khetlal', 'পাঁচবিবি': 'Panchbibi', 'জয়পুরহাট সদর': 'Joypurhat Sadar',
  'ভোলাহাট': 'Bholahat', 'গোমস্তাপুর': 'Gomastapur', 'নাচোল': 'Nachole', 'চাঁপাইনবাবগঞ্জ সদর': 'Chapainawabganj Sadar', 'শিবগঞ্জ (চাঁপাইনবাবগঞ্জ)': 'Shibganj',
  'আত্রাই': 'Atrai', 'বদলগাছী': 'Badalgachhi', 'ধামইরহাট': 'Dhamoirhat', 'মহাদেবপুর': 'Mahadevpur', 'মান্দা': 'Manda', 'নিয়ামতপুর': 'Niamatpur', 'নওগাঁ সদর': 'Naogaon Sadar', 'পত্নীতলা': 'Patnitala', 'পোরশা': 'Porsha', 'রাণীনগর': 'Raninagar', 'সাপাহার': 'Sapahar',
  'অভয়নগর': 'Abhaynagar', 'বাঘারপাড়া': 'Bagharpara', 'চৌগাছা': 'Chaugachha', 'ঝিকরগাছা': 'Jhikargachha', 'কেশবপুর': 'Keshabpur', 'মণিরামপুর': 'Manirampur', 'শার্শা': 'Sharsha', 'যশোর সদর': 'Jashore Sadar',
  'আশাশুনি': 'Assasuni', 'দেবহাটা': 'Debhata', 'কালীগঞ্জ (সাতক্ষীরা)': 'Kaliganj', 'কলারোয়া': 'Kalaroa', 'সাতক্ষীরা সদর': 'Satkhira Sadar', 'শ্যামনগর': 'Shyamnagar', 'তালা': 'Tala',
  'গাংনী': 'Gangni', 'মুজিবনগর': 'Mujibnagar', 'মেহেরপুর সদর': 'Meherpur Sadar',
  'কালিয়া': 'Kalia', 'লোহাগড়া (নড়াইল)': 'Lohagara', 'নড়াইল সদর': 'Narail Sadar',
  'আলমডাঙ্গা': 'Alamdanga', 'চুয়াডাঙ্গা সদর': 'Chuadanga Sadar', 'দামুড়হুদা': 'Damurhuda', 'জীবননগর': 'Jibannagar',
  'ভেড়ামারা': 'Bheramara', 'দৌলতপুর (কুষ্টিয়া)': 'Daulatpur', 'কুমারখালী': 'Kumarkhali', 'কুষ্টিয়া সদর': 'Kushtia Sadar', 'মিরপুর (কুষ্টিয়া)': 'Mirpur', 'খোকসা': 'Khoksa',
  'মহম্মদপুর': 'Mohammadpur', 'মাগুরা সদর': 'Magura Sadar', 'শালিখা': 'Shalikha', 'শ্রীপুর (মাগুরা)': 'Sreepur',
  'বাগেরহাট সদর': 'Bagerhat Sadar', 'চিতলমারী': 'Chitalmari', 'ফকিরহাট': 'Fakirhat', 'কচুয়া (বাগেরহাট)': 'Kachua', 'মোংলা': 'Mongla', 'মোরেলগঞ্জ': 'Morrelganj', 'মোল্লাহাট': 'Mollahat', 'রামপাল': 'Rampal', 'শরণখোলা': 'Sharankhola',
  'হরিণাকুণ্ডু': 'Harinakunda', 'ঝিনাইদহ সদর': 'Jhenaidah Sadar', 'কালীগঞ্জ (ঝিনাইদহ)': 'Kaliganj', 'কোটচাঁদপুর': 'Kotchandpur', 'মহেশপুর': 'Maheshpur', 'শৈলকুপা': 'Shailkupa',
  'ঝালকাঠি সদর': 'Jhalokati Sadar', 'কাঁঠালিয়া': 'Kathalia', 'নলছিটি': 'Nalchity', 'রাজাপুর': 'Rajapur',
  'বাউফল': 'Bauphal', 'দশমিনা': 'Dashmina', 'গলাচিপা': 'Galachipa', 'কলাপাড়া': 'Kalapara', 'মির্জাগঞ্জ': 'Mirzaganj', 'পটুয়াখালী সদর': 'Patuakhali Sadar', 'রাঙ্গাবালী': 'Rangabali',
  'ভাণ্ডারিয়া': 'Bhandaria', 'কাউখালী (পিরোজপুর)': 'Kawkhali', 'মঠবাড়িয়া': 'Mathbaria', 'নাজিরপুর': 'Nazirpur', 'নেছারাবাদ': 'Nesarabad', 'পিরোজপুর সদর': 'Pirojpur Sadar', 'জিয়ানগর': 'Zianagar',
  'বোরহানউদ্দিন': 'Borhanuddin', 'চরফ্যাশন': 'Charfasson', 'দৌলতখান': 'Daulatkhan', 'লালমোহন': 'Lalmohan', 'মনপুরা': 'Monpura', 'তজুমদ্দিন': 'Tazumuddin', 'ভোলা সদর': 'Bhola Sadar',
  'আমতলী': 'Amtali', 'বামনা': 'Bamna', 'বরগুনা সদর': 'Barguna Sadar', 'বেতাগী': 'Betagi', 'পাথরঘাটা': 'Pathorghata', 'তালতলী': 'Taltali',
  'বড়লেখা': 'Barlekha', 'জুড়ী': 'Juri', 'কমলগঞ্জ': 'Kamalganj', 'কুলাউড়া': 'Kulaura', 'মৌলভীবাজার সদর': 'Moulvibazar Sadar', 'রাজনগর': 'Rajnagar', 'শ্রীমঙ্গল': 'Srimangal',
  'আজমিরীগঞ্জ': 'Ajmiriganj', 'বাহুবল': 'Bahubal', 'বানিয়াচং': 'Baniachong', 'চুনারুঘাট': 'Chunarughat', 'হবিগঞ্জ সদর': 'Habiganj Sadar', 'লাখাই': 'Lakhai', 'মাধবপুর': 'Madhabpur', 'নবীগঞ্জ': 'Nabiganj',
  'বিশ্বম্ভরপুর': 'Bishwamvarpur', 'ছাতক': 'Chhatak', 'দিরাই': 'Dirai', 'দোয়ারাবাজার': 'Dowarabazar', 'জগন্নাথপুর': 'Jagannathpur', 'জামালগঞ্জ': 'Jamalganj', 'সুনামগঞ্জ সদর': 'Sunamganj Sadar', 'শাল্লা': 'Shalla', 'তাহিরপুর': 'Tahirpur', 'ধর্মপাশা': 'Dharmapasha', 'মধ্যনগর': 'Madhyanagar',
  'আটপাড়া': 'Atpara', 'বারহাট্টা': 'Barhatta', 'দুর্গাপুর (নেত্রকোনা)': 'Durgapur', 'খালিয়াজুরী': 'Khaliajuri', 'কলমাকান্দা': 'Kolmakanda', 'কেন্দুয়া': 'Kendua', 'মদন': 'Madan', 'মোহনগঞ্জ': 'Mohanganj', 'নেত্রকোনা সদর': 'Netrokona Sadar', 'পূর্বধলা': 'Purbadhala',
  'বকশীগঞ্জ': 'Bakshiganj', 'দেওয়ানগঞ্জ': 'Dewanganj', 'ইসলামপুর': 'Islampur', 'জামালপুর সদর': 'Jamalpur Sadar', 'মাদারগঞ্জ': 'Madarganj', 'মেলান্দহ': 'Melandaha', 'সরিষাবাড়ী': 'Sarishabari',
  'ঝিনাইগাতী': 'Jhenaigati', 'নকলা': 'Nakla', 'নালিতাবাড়ী': 'Nalitabari', 'শেরপুর সদর': 'Sherpur Sadar', 'শ্রীবরদী': 'Sreebardi',
};

const allUpazilaEntries = Object.keys(upazilaEnNames).map(bn => ({ bn, en: upazilaEnNames[bn] }));
export default function CustomerAuth({ onSuccess }) {
 const [isLogin, setIsLogin] = useState(true);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [district, setDistrict] = useState('');
  const [upazila, setUpazila] = useState('');
    const [loading, setLoading] = useState(false);
  const [otpStep, setOtpStep] = useState('phone');
  const [otpCode, setOtpCode] = useState('');
   const [maskedEmail, setMaskedEmail] = useState('');
  const [expiresAt, setExpiresAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (otpStep !== 'code' || !expiresAt) return;
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [otpStep, expiresAt]);

  // কোড পাঠানোর কত সেকেন্ড পর "আবার কোড পাঠান" চালু হবে। ৩০০ = মেয়াদ শেষ হলে। ৬০ করলে ১ মিনিট পর
  const RESEND_AFTER_SEC = 300;
  const canResend = (300 - secondsLeft) >= RESEND_AFTER_SEC;

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        const user = session.user;
        const name = user.user_metadata?.full_name || user.email?.split('@')[0] || 'User';
        const phone = user.phone || user.user_metadata?.phone || '00000000000';
        localStorage.setItem('customer_name', name);
        localStorage.setItem('customer_phone', phone);
        localStorage.setItem('customer_district', '');
        localStorage.setItem('customer_upazila', '');
        onSuccess({ name, phone, district: '', upazila: '' });
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const upazilas = district ? (districtUpazilas[district] || []) : [];
   async function sendOtp() {
    const p = phone.trim();
    if (!p) { alert('ফোন নম্বর দিন!'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/otp/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: p }) });
      const data = await res.json();
      if (data.ok) {
        setMaskedEmail(data.maskedEmail || '');
        setOtpCode('');
              setOtpStep('code');
        setSecondsLeft(300);
        setExpiresAt(Date.now() + 5 * 60 * 1000);
      } else {
        alert(data.message || 'কোড পাঠানো যায়নি');
      }
    } catch (e) {
      alert('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন');
    }
    setLoading(false);
  }

  async function verifyOtp() {
    if (!otpCode.trim()) { alert('কোড দিন!'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/otp/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: phone.trim(), code: otpCode.trim() }) });
      const data = await res.json();
      if (data.ok && data.customer) {
        const c = data.customer;
               localStorage.setItem('customer_phone', c.phone);
        if (data.token) localStorage.setItem('customer_token', data.token);
        localStorage.setItem('customer_name', c.name);
        localStorage.setItem('customer_district', c.district || '');
        localStorage.setItem('customer_upazila', c.upazila || '');
        if (c.email) localStorage.setItem('customer_email', c.email);
               window.dispatchEvent(new Event('customerLoggedIn'));
        onSuccess(c);
      } else {
            alert(data.message || 'কোড ভুল হয়েছে');
        if (data.locked) { setOtpStep('phone'); setOtpCode(''); }
      }
    } catch (e) {
      alert('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন');
    }
    setLoading(false);
  }

    async function handleRegister() {
    if (!name || !phone || !email || !district || !upazila) { alert('সব তথ্য দিন!'); return; }
    if (phone.trim().length < 11) { alert('সঠিক ফোন নম্বর দিন!'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email, district, upazila }),
      });
      const result = await res.json();
      if (result.exists) {
        alert('এই নম্বরে আগেই অ্যাকাউন্ট আছে! লগিন করুন।');
        setIsLogin(true);
      } else if (result.ok && result.customer) {
        const data = result.customer;
              localStorage.setItem('customer_phone', data.phone);
        if (result.token) localStorage.setItem('customer_token', result.token);
        localStorage.setItem('customer_name', data.name);
        localStorage.setItem('customer_district', data.district);
        localStorage.setItem('customer_upazila', data.upazila);
        localStorage.setItem('customer_email', data.email || '');
               window.dispatchEvent(new Event('customerLoggedIn'));
        onSuccess(data);
      } else {
        alert(result.message || 'সমস্যা হয়েছে');
      }
    } catch (e) {
      alert('নেটওয়ার্ক সমস্যা, আবার চেষ্টা করুন');
    }
    setLoading(false);
  }
  return (
    <div style={{ minHeight: '100%', background: '#fdf2f8', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '8px' }}>
      <div style={{ background: 'white', borderRadius: '20px', boxShadow: '0 4px 20px rgba(219,39,119,0.15)', padding: '24px 20px', maxWidth: '400px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#db2777', margin: '0 0 8px 0' }}>🛒 সোহেল মার্ট</h1>
          <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>মাই বাজার</p>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          <button onClick={() => setIsLogin(true)}
            style={{ flex: 1, padding: '10px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: '600', fontSize: '14px', background: isLogin ? '#db2777' : '#f3f4f6', color: isLogin ? 'white' : '#374151' }}>
            লগিন
          </button>
          <button onClick={() => setIsLogin(false)}
            style={{ flex: 1, padding: '10px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: '600', fontSize: '14px', background: !isLogin ? '#db2777' : '#f3f4f6', color: !isLogin ? 'white' : '#374151' }}>
            রেজিস্ট্রেশন
          </button>
        </div>

        {!isLogin && (
          <div style={{ background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: '12px', padding: '12px', marginBottom: '16px' }}>
            <p style={{ fontSize: '13px', color: '#db2777', margin: 0, textAlign: 'center', fontWeight: '500' }}>
              ⚠️ সঠিক তথ্য দিয়ে রেজিস্ট্রেশন করুন। অর্ডার করার সময় এই তথ্যগুলো স্বয়ংক্রিয়ভাবে বসে যাবে এবং পরবর্তীতে পরিবর্তন করা যাবে না।
            </p>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {!isLogin && (
            <div>
              <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>আপনার নাম *</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="পূর্ণ নাম লিখুন"
                style={{ border: '2px solid #d1d5db', borderRadius: '10px', padding: '10px 14px', width: '100%', fontSize: '14px', outline: 'none', boxSizing: 'border-box', color: '#1f2937' }} />
            </div>
          )}

          <div>
            <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>ফোন নম্বর *</label>
            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX"
              style={{ border: '2px solid #d1d5db', borderRadius: '10px', padding: '10px 14px', width: '100%', fontSize: '14px', outline: 'none', boxSizing: 'border-box', color: '#1f2937' }} />
          </div>

          {!isLogin && (
            <div>
              <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>ইমেইল *</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="example@gmail.com"
                style={{ border: '2px solid #d1d5db', borderRadius: '10px', padding: '10px 14px', width: '100%', fontSize: '14px', outline: 'none', boxSizing: 'border-box', color: '#1f2937' }} />
            </div>
          )}

          {!isLogin && (
            <>
             <div style={{ position: 'relative' }}>
                <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>জেলা *</label>
                <input
                  value={district}
                  onChange={e => { setDistrict(e.target.value); setUpazila(''); }}
                  placeholder="জেলা লিখুন বা সিলেক্ট করুন..."
                  style={{ border: '2px solid #d1d5db', borderRadius: '10px', padding: '10px 14px', width: '100%', fontSize: '14px', outline: 'none', boxSizing: 'border-box', color: '#1f2937' }}
                />
              {district && !districtUpazilas[district] && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '2px solid #fbcfe8', borderRadius: '10px', maxHeight: '200px', overflowY: 'auto', zIndex: 100, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                    {districtEntries.filter(d => d.bn.includes(district) || d.en.toLowerCase().includes(district.toLowerCase())).map(d => (
                      <div key={d.bn} onClick={() => { setDistrict(d.bn); setUpazila(''); }} style={{ padding: '10px 14px', cursor: 'pointer', fontSize: '14px', color: '#1f2937', borderBottom: '1px solid #f3f4f6' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#fdf2f8'}
                        onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                        {d.bn} <span style={{ color: '#9ca3af', fontSize: '12px' }}>({d.en})</span>
                      </div>
                    ))}
                    {districtEntries.filter(d => d.bn.includes(district) || d.en.toLowerCase().includes(district.toLowerCase())).length === 0 && (
                      <div style={{ padding: '10px 14px', fontSize: '13px', color: '#9ca3af' }}>কোনো জেলা পাওয়া যায়নি</div>
                    )}
                  </div>
                )}
              </div>

        
              <div style={{ position: 'relative' }}>
                <label style={{ fontSize: '12px', color: '#6b7280', display: 'block', marginBottom: '4px' }}>উপজেলা *</label>
                <input
                  value={upazila}
                  onChange={e => setUpazila(e.target.value)}
                  disabled={!districtUpazilas[district]}
                  placeholder={districtUpazilas[district] ? 'উপজেলা লিখুন বা সিলেক্ট করুন...' : 'আগে জেলা সিলেক্ট করুন'}
                  style={{ border: '2px solid #d1d5db', borderRadius: '10px', padding: '10px 14px', width: '100%', fontSize: '14px', outline: 'none', boxSizing: 'border-box', color: '#1f2937', opacity: !districtUpazilas[district] ? 0.5 : 1 }}
                />
                                {districtUpazilas[district] && upazila && !districtUpazilas[district]?.includes(upazila) && (
                  <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '2px solid #fbcfe8', borderRadius: '10px', maxHeight: '200px', overflowY: 'auto', zIndex: 100, boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                    {(districtUpazilas[district] || []).filter(u => u.includes(upazila) || (upazilaEnNames[u] || '').toLowerCase().includes(upazila.toLowerCase())).map(u => (
                      <div key={u} onClick={() => setUpazila(u)} style={{ padding: '10px 14px', cursor: 'pointer', fontSize: '14px', color: '#1f2937', borderBottom: '1px solid #f3f4f6' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#fdf2f8'}
                        onMouseLeave={e => e.currentTarget.style.background = 'white'}>
                        {u} {upazilaEnNames[u] && <span style={{ color: '#9ca3af', fontSize: '12px' }}>({upazilaEnNames[u]})</span>}
                      </div>
                    ))}
                    {(districtUpazilas[district] || []).filter(u => u.includes(upazila) || (upazilaEnNames[u] || '').toLowerCase().includes(upazila.toLowerCase())).length === 0 && (
                      <div style={{ padding: '10px 14px', fontSize: '13px', color: '#9ca3af' }}>কোনো উপজেলা পাওয়া যায়নি</div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
          {isLogin && otpStep === 'code' && (
            <div style={{ background: '#fdf2f8', border: '1px solid #fbcfe8', borderRadius: '12px', padding: '12px' }}>
                          <p style={{ fontSize: '13px', color: '#374151', margin: '0 0 8px 0' }}>
                {maskedEmail ? `${maskedEmail} ঠিকানায় ৬ অঙ্কের কোড পাঠানো হয়েছে` : 'আপনার ইমেইলে কোড পাঠানো হয়েছে'}
              </p>
              <p style={{ fontSize: '14px', fontWeight: 'bold', margin: '0 0 8px 0', textAlign: 'center', color: secondsLeft > 0 ? '#db2777' : '#dc2626' }}>
                {secondsLeft > 0 ? `⏱ ${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(secondsLeft % 60).padStart(2, '0')} মিনিট বাকি` : 'কোডের মেয়াদ শেষ। নতুন কোড নিন।'}
              </p>
              <input value={otpCode} onChange={e => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="৬ অঙ্কের কোড"
                style={{ border: '2px solid #d1d5db', borderRadius: '10px', padding: '10px 14px', width: '100%', fontSize: '16px', outline: 'none', boxSizing: 'border-box', color: '#1f2937', letterSpacing: '4px', textAlign: 'center' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px' }}>
               <button type="button" onClick={sendOtp} disabled={loading || !canResend} style={{ background: 'none', border: 'none', color: canResend ? '#db2777' : '#9ca3af', fontSize: '12px', cursor: canResend ? 'pointer' : 'not-allowed', padding: 0 }}>{canResend ? 'আবার কোড পাঠান' : 'আবার কোড পাঠান (অপেক্ষা করুন)'}</button>
                <button type="button" onClick={() => { setOtpStep('phone'); setOtpCode(''); }} style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '12px', cursor: 'pointer', padding: 0 }}>নম্বর বদলান</button>
              </div>
            </div>
          )}

       <button onClick={isLogin ? (otpStep === 'code' ? verifyOtp : sendOtp) : handleRegister} disabled={loading}
            style={{ background: '#db2777', color: 'white', border: 'none', borderRadius: '12px', padding: '14px', fontSize: '16px', fontWeight: 'bold', cursor: 'pointer', opacity: loading ? 0.5 : 1, marginTop: '8px' }}>
            {loading ? 'অপেক্ষা করুন...' : isLogin ? (otpStep === 'code' ? 'লগিন করুন' : 'কোড পাঠান') : 'রেজিস্ট্রেশন করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}