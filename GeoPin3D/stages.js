(function (root) {
  'use strict';
  const stages = [
    { id: 1, name: 'برج ایفل', country: 'فرانسه', city: 'پاریس', target: { lat: 48.858370, lng: 2.294481 }, heading: 32, pitch: -48, height: 2200 },
    { id: 2, name: 'کولوسئوم', country: 'ایتالیا', city: 'رم', target: { lat: 41.890210, lng: 12.492231 }, heading: 18, pitch: -48, height: 1800 },
    { id: 3, name: 'تایمز اسکوئر', country: 'ایالات متحده آمریکا', city: 'نیویورک', target: { lat: 40.758000, lng: -73.985500 }, heading: 214, pitch: -52, height: 2600 },
    { id: 4, name: 'برج خلیفه', country: 'امارات متحده عربی', city: 'دبی', target: { lat: 25.197200, lng: 55.274400 }, heading: 135, pitch: -48, height: 2300 },
    { id: 5, name: 'مارینا بی سندز', country: 'سنگاپور', city: 'سنگاپور', target: { lat: 1.283400, lng: 103.860700 }, heading: 205, pitch: -48, height: 2100 },
    { id: 6, name: 'بیگ‌بن', country: 'بریتانیا', city: 'لندن', target: { lat: 51.500700, lng: -0.124600 }, heading: 35, pitch: -50, height: 2100 },
    { id: 7, name: 'ساگرادا فامیلیا', country: 'اسپانیا', city: 'بارسلونا', target: { lat: 41.403600, lng: 2.174400 }, heading: 300, pitch: -50, height: 1900 },
    { id: 8, name: 'خانه اپرای سیدنی', country: 'استرالیا', city: 'سیدنی', target: { lat: -33.856800, lng: 151.215300 }, heading: 145, pitch: -48, height: 2500 },
    { id: 9, name: 'برج توکیو', country: 'ژاپن', city: 'توکیو', target: { lat: 35.658600, lng: 139.745400 }, heading: 18, pitch: -50, height: 2400 },
    { id: 10, name: 'پل گلدن گیت', country: 'ایالات متحده آمریکا', city: 'سان‌فرانسیسکو', target: { lat: 37.819900, lng: -122.478300 }, heading: 265, pitch: -44, height: 2600 }
  ];
  const frozenStages = Object.freeze(stages.map(stage => Object.freeze({ ...stage, target: Object.freeze({ ...stage.target }) })));
  if (typeof module === 'object' && module.exports) module.exports = frozenStages;
  root.GEOPIN_STAGES = frozenStages;
})(typeof globalThis !== 'undefined' ? globalThis : this);
