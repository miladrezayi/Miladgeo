(function (root) {
  'use strict';
  const stages = [
    { id: 1, name: "برج ایفل", country: "فرانسه", city: "پاریس", target: { lat: 48.8584, lng: 2.2945 }, heading: 0, pitch: -48, height: 1800 },
    { id: 2, name: "کانال بزرگ", country: "ایتالیا", city: "ونیز", target: { lat: 45.4408, lng: 12.3155 }, heading: 47, pitch: -48, height: 1980 },
    { id: 3, name: "شیبویا", country: "ژاپن", city: "توکیو", target: { lat: 35.6595, lng: 139.7005 }, heading: 94, pitch: -48, height: 2160 },
    { id: 4, name: "شهر قدیمی", country: "ترکیه", city: "استانبول", target: { lat: 41.0082, lng: 28.9784 }, heading: 141, pitch: -48, height: 2340 },
    { id: 5, name: "میدان نقش جهان", country: "ایران", city: "اصفهان", target: { lat: 32.6546, lng: 51.668 }, heading: 188, pitch: -48, height: 2520 },
    { id: 6, name: "دروازه براندنبورگ", country: "آلمان", city: "برلین", target: { lat: 52.5163, lng: 13.3777 }, heading: 235, pitch: -48, height: 1800 },
    { id: 7, name: "میدان تایمز", country: "آمریکا", city: "نیویورک", target: { lat: 40.758, lng: -73.9855 }, heading: 282, pitch: -48, height: 1980 },
    { id: 8, name: "پل گلدن گیت", country: "آمریکا", city: "سان‌فرانسیسکو", target: { lat: 37.8199, lng: -122.4783 }, heading: 329, pitch: -48, height: 2160 },
    { id: 9, name: "بیگ بن", country: "بریتانیا", city: "لندن", target: { lat: 51.5007, lng: -0.1246 }, heading: 16, pitch: -48, height: 2340 },
    { id: 10, name: "کولوسئوم", country: "ایتالیا", city: "رم", target: { lat: 41.9028, lng: 12.4964 }, heading: 63, pitch: -48, height: 2520 },
    { id: 11, name: "مرکز شهر", country: "اسپانیا", city: "مادرید", target: { lat: 40.4168, lng: -3.7038 }, heading: 110, pitch: -48, height: 1800 },
    { id: 12, name: "منهتن", country: "آمریکا", city: "نیویورک", target: { lat: 40.7128, lng: -74.006 }, heading: 157, pitch: -48, height: 1980 },
    { id: 13, name: "برج خلیفه", country: "امارات", city: "دبی", target: { lat: 25.1972, lng: 55.2744 }, heading: 204, pitch: -48, height: 2160 },
    { id: 14, name: "تاج محل", country: "هند", city: "آگرا", target: { lat: 27.1751, lng: 78.0421 }, heading: 251, pitch: -48, height: 2340 },
    { id: 15, name: "بندر ویکتوریا", country: "چین", city: "هنگ‌کنگ", target: { lat: 22.3193, lng: 114.1694 }, heading: 298, pitch: -48, height: 2520 },
    { id: 16, name: "مارینا بی", country: "سنگاپور", city: "سنگاپور", target: { lat: 1.2834, lng: 103.8607 }, heading: 345, pitch: -48, height: 1800 },
    { id: 17, name: "خانه اپرا", country: "استرالیا", city: "سیدنی", target: { lat: -33.8568, lng: 151.2153 }, heading: 32, pitch: -48, height: 1980 },
    { id: 18, name: "مجسمه مسیح", country: "برزیل", city: "ریودوژانیرو", target: { lat: -22.9519, lng: -43.2105 }, heading: 79, pitch: -48, height: 2160 },
    { id: 19, name: "ماچو پیچو", country: "پرو", city: "ماچو پیچو", target: { lat: -13.1631, lng: -72.545 }, heading: 126, pitch: -48, height: 2340 },
    { id: 20, name: "مرکز شهر", country: "مصر", city: "قاهره", target: { lat: 30.0444, lng: 31.2357 }, heading: 173, pitch: -48, height: 2520 },
    { id: 21, name: "باند", country: "چین", city: "شانگهای", target: { lat: 31.2304, lng: 121.4737 }, heading: 220, pitch: -48, height: 1800 },
    { id: 22, name: "مرکز شهر", country: "ژاپن", city: "اوساکا", target: { lat: 34.6937, lng: 135.5023 }, heading: 267, pitch: -48, height: 1980 },
    { id: 23, name: "مرکز شهر", country: "ژاپن", city: "توکیو", target: { lat: 35.6762, lng: 139.6503 }, heading: 314, pitch: -48, height: 2160 },
    { id: 24, name: "اهرام جیزه", country: "مصر", city: "جیزه", target: { lat: 29.9792, lng: 31.1342 }, heading: 1, pitch: -48, height: 2340 },
    { id: 25, name: "گرند کنیون", country: "آمریکا", city: "آریزونا", target: { lat: 36.0544, lng: -112.1401 }, heading: 48, pitch: -48, height: 2520 },
    { id: 26, name: "اورست", country: "نپال", city: "اورست", target: { lat: 27.9881, lng: 86.925 }, heading: 95, pitch: -48, height: 1800 },
    { id: 27, name: "ابوالهول", country: "مصر", city: "جیزه", target: { lat: 29.9955, lng: 31.14 }, heading: 142, pitch: -48, height: 1980 },
    { id: 28, name: "ساحل", country: "ترکیه", city: "آنتالیا", target: { lat: 36.8969, lng: 30.7133 }, heading: 189, pitch: -48, height: 2160 },
    { id: 29, name: "مرکز شهر", country: "چین", city: "پکن", target: { lat: 39.9042, lng: 116.4074 }, heading: 236, pitch: -48, height: 2340 },
    { id: 30, name: "مرکز شهر", country: "اتریش", city: "وین", target: { lat: 48.2082, lng: 16.3738 }, heading: 283, pitch: -48, height: 2520 },
    { id: 31, name: "مرکز شهر", country: "سوئد", city: "استکهلم", target: { lat: 59.3293, lng: 18.0686 }, heading: 330, pitch: -48, height: 1800 },
    { id: 32, name: "مرکز شهر", country: "فنلاند", city: "هلسینکی", target: { lat: 60.1699, lng: 24.9384 }, heading: 17, pitch: -48, height: 1980 },
    { id: 33, name: "مرکز شهر", country: "ایران", city: "تهران", target: { lat: 35.6892, lng: 51.389 }, heading: 64, pitch: -48, height: 2160 },
    { id: 34, name: "حافظیه", country: "ایران", city: "شیراز", target: { lat: 29.5918, lng: 52.5837 }, heading: 111, pitch: -48, height: 2340 },
    { id: 35, name: "حرم رضوی", country: "ایران", city: "مشهد", target: { lat: 36.2605, lng: 59.6168 }, heading: 158, pitch: -48, height: 2520 },
    { id: 36, name: "گنبد جبلیه", country: "ایران", city: "کرمان", target: { lat: 30.2839, lng: 57.0834 }, heading: 205, pitch: -48, height: 1800 },
    { id: 37, name: "ساحل", country: "ایران", city: "بندرعباس", target: { lat: 27.1865, lng: 56.2808 }, heading: 252, pitch: -48, height: 1980 }
  ];
  const frozenStages = Object.freeze(stages.map(stage => Object.freeze({ ...stage, target: Object.freeze({ ...stage.target }) })));
  if (typeof module === 'object' && module.exports) module.exports = frozenStages;
  root.GEOPIN_STAGES = frozenStages;
})(typeof globalThis !== 'undefined' ? globalThis : this);
