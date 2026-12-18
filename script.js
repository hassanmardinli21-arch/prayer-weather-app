// ============================================
// إعدادات المواقع
// ============================================
const LOCATIONS = {
  istanbul: {
    name: 'إسطنبول',
    emoji: '🇹🇷',
    lat: 41.0082,
    lon: 28.9784,
    timezone: 'Europe/Istanbul',
    prayerMethod: 'Turkey',
    tzLabel: 'بتوقيت إسطنبول'
  },
  aleppo: {
    name: 'حلب',
    emoji: '🇸🇾',
    lat: 36.2021,
    lon: 37.1343,
    timezone: 'Asia/Damascus',
    prayerMethod: 'MuslimWorldLeague',
    tzLabel: 'بتوقيت حلب'
  }
};

let userLocation = null;

// ============================================
// خرائط رموز الطقس
// ============================================
const WEATHER_CODES = {
  0: { icon: '☀️', desc: 'صافٍ' }, 1: { icon: '🌤️', desc: 'صافٍ غالبًا' },
  2: { icon: '⛅', desc: 'غائم جزئيًا' }, 3: { icon: '☁️', desc: 'غائم' },
  45: { icon: '🌫️', desc: 'ضباب' }, 48: { icon: '🌫️', desc: 'ضباب متجمد' },
  51: { icon: '🌦️', desc: 'رذاذ خفيف' }, 53: { icon: '🌦️', desc: 'رذاذ' },
  55: { icon: '🌧️', desc: 'رذاذ كثيف' }, 61: { icon: '🌧️', desc: 'مطر خفيف' },
  63: { icon: '🌧️', desc: 'مطر' }, 65: { icon: '🌧️', desc: 'مطر غزير' },
  71: { icon: '🌨️', desc: 'ثلج خفيف' }, 73: { icon: '🌨️', desc: 'ثلج' },
  75: { icon: '❄️', desc: 'ثلج كثيف' }, 80: { icon: '🌦️', desc: 'زخات مطر' },
  81: { icon: '🌧️', desc: 'زخات متوسطة' }, 82: { icon: '⛈️', desc: 'زخات غزيرة' },
  95: { icon: '⛈️', desc: 'عاصفة رعدية' }, 96: { icon: '⛈️', desc: 'عاصفة مع برد' },
  99: { icon: '⛈️', desc: 'عاصفة شديدة' }
};

function getWeatherInfo(code) {
  return WEATHER_CODES[code] || { icon: '🌡️', desc: 'غير معروف' };
}

// ============================================
// أدوات التاريخ والوقت
// ============================================
const ARABIC_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

function getTimeInZone(date, timezone) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone, hour: '2-digit', minute: '2-digit', hour12: false
  }).formatToParts(date);
  const hour = parts.find(p => p.type === 'hour').value;
  const minute = parts.find(p => p.type === 'minute').value;
  return `${hour}:${minute}`;
}

function getGregorianDate(date, timezone) {
  return new Intl.DateTimeFormat('ar-SA-u-ca-gregory', {
    timeZone: timezone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(date);
}

function getHijriDate(date, timezone) {
  return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
    timeZone: timezone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  }).format(date) + ' هـ';
}

// ============================================
// حساب أوقات الصلاة
// ============================================
function getPrayerTimes(lat, lon, method, timezone) {
  const coordinates = new adhan.Coordinates(lat, lon);
  const params = adhan.CalculationMethod[method]();
  const date = new Date();
  const offset = getTimezoneOffset(timezone);
  const prayerTimes = new adhan.PrayerTimes(coordinates, date, params);

  const format = (time) => {
    const d = new Date(time.getTime() + offset * 60000);
    const h = String(d.getUTCHours()).padStart(2, '0');
    const m = String(d.getUTCMinutes()).padStart(2, '0');
    return `${h}:${m}`;
  };

  return {
    fajr: format(prayerTimes.fajr), sunrise: format(prayerTimes.sunrise),
    dhuhr: format(prayerTimes.dhuhr), asr: format(prayerTimes.asr),
    maghrib: format(prayerTimes.maghrib), isha: format(prayerTimes.isha),
    raw: {
      fajr: prayerTimes.fajr, sunrise: prayerTimes.sunrise, dhuhr: prayerTimes.dhuhr,
      asr: prayerTimes.asr, maghrib: prayerTimes.maghrib, isha: prayerTimes.isha
    }
  };
}

function getTimezoneOffset(timezone) {
  const now = new Date();
  const utcDate = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
  const tzDate = new Date(now.toLocaleString('en-US', { timeZone: timezone }));
  return (tzDate - utcDate) / 60000;
}

function getNextPrayer(rawTimes) {
  const now = new Date();
  const order = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  for (const key of order) { if (rawTimes[key] > now) return key; }
  return 'fajr';
}

// ============================================
// جلب الطقس
// ============================================
async function fetchWeather(lat, lon, timezone) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weathercode&daily=temperature_2m_max,temperature_2m_min,weathercode` +
    `&timezone=${encodeURIComponent(timezone)}&forecast_days=7`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('فشل جلب بيانات الطقس');
  return await response.json();
}

// ============================================
// بناء بطاقة HTML
// ============================================
function buildCard(location, weatherData, prayerTimes, secondaryTimeLabel, secondaryTimeValue) {
  const now = new Date();
  const timezone = location.timezone;
  const mainTime = getTimeInZone(now, timezone);
  const gregorian = getGregorianDate(now, timezone);
  const hijri = getHijriDate(now, timezone);
  const currentWeather = getWeatherInfo(weatherData.current.weathercode);
  const currentTemp = Math.round(weatherData.current.temperature_2m);

  let forecastHTML = '';
  for (let i = 0; i < 7; i++) {
    const dateStr = weatherData.daily.time[i];
    const dateObj = new Date(dateStr + 'T12:00:00');
    const dayName = ARABIC_DAYS[dateObj.getDay()];
    const info = getWeatherInfo(weatherData.daily.weathercode[i]);
    const max = Math.round(weatherData.daily.temperature_2m_max[i]);
    const min = Math.round(weatherData.daily.temperature_2m_min[i]);
    forecastHTML += `
      <div class="forecast-day">
        <div class="day-name">${dayName}</div>
        <div class="day-icon">${info.icon}</div>
        <div class="day-temps"><span class="temp-max">${max}°</span><span class="temp-min">${min}°</span></div>
      </div>`;
  }

  const nextPrayer = getNextPrayer(prayerTimes.raw);
  const prayerItems = [
    { key: 'fajr', name: 'الفجر' }, { key: 'sunrise', name: 'الشروق' },
    { key: 'dhuhr', name: 'الظهر' }, { key: 'asr', name: 'العصر' },
    { key: 'maghrib', name: 'المغرب' }, { key: 'isha', name: 'العشاء' }
  ];

  const prayerHTML = prayerItems.map(p => `
    <div class="prayer-item ${p.key === nextPrayer ? 'next' : ''}">
      <span class="name">${p.name}</span><span class="time">${prayerTimes[p.key]}</span>
    </div>`).join('');

  return `
    <div class="card">
      <div class="card-header"><div class="card-title">${location.emoji} ${location.name}</div></div>
      <div class="card-time">
        <div class="time-main">${mainTime} <span class="time-label">(${location.tzLabel})</span></div>
        <div class="time-secondary"><span>🕐</span><span class="time-value">${secondaryTimeValue}</span><span>(${secondaryTimeLabel})</span></div>
      </div>
      <div class="date-block">
        <div class="date-line"><span class="icon">📅</span><span>${gregorian}</span></div>
        <div class="date-line"><span class="icon">🌙</span><span>${hijri}</span></div>
      </div>
      <div class="weather-block">
        <div class="weather-current">
          <div class="weather-icon">${currentWeather.icon}</div>
          <div><div class="weather-temp">${currentTemp}°C</div><div class="weather-desc">${currentWeather.desc}</div></div>
        </div>
        <div class="weather-forecast">${forecastHTML}</div>
      </div>
      <div class="prayer-block">
        <div class="prayer-title">🕌 أوقات الصلاة</div>
        <div class="prayer-list">${prayerHTML}</div>
      </div>
    </div>`;
}

// ============================================
// الحصول على موقع المستخدم
// ============================================
function getUserLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('المتصفح لا يدعم تحديد الموقع')); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      (err) => reject(new Error('لم يتم السماح بالوصول للموقع')),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
}

// ============================================
// تحديد ما إذا كان الموقع في سوريا أو تركيا (لتصحيح الطريقة)
// ============================================
const SYRIAN_CITIES = [
  { name: 'حلب', lat: 36.2021, lon: 37.1343, radius: 60 },
  { name: 'دمشق', lat: 33.5138, lon: 36.2765, radius: 50 },
  { name: 'حمص', lat: 34.7324, lon: 36.7137, radius: 45 },
  { name: 'حماة', lat: 35.1318, lon: 36.7578, radius: 45 },
  { name: 'اللاذقية', lat: 35.5317, lon: 35.7901, radius: 45 },
  { name: 'طرطوس', lat: 34.8890, lon: 35.8866, radius: 40 },
  { name: 'إدلب', lat: 35.9306, lon: 36.6339, radius: 40 },
  { name: 'دير الزور', lat: 35.3359, lon: 40.1408, radius: 60 },
  { name: 'الرقة', lat: 35.9594, lon: 39.0079, radius: 60 }
];

function distanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) ** 2 +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

function detectSyrianCity(lat, lon) {
  for (const c of SYRIAN_CITIES) {
    if (distanceKm(lat, lon, c.lat, c.lon) <= c.radius) return c.name;
  }
  return null;
}

function isInTurkey(lat, lon) {
  // حدود تقريبية لتركيا
  return lat >= 35.8 && lat <= 42.2 && lon >= 25.6 && lon <= 44.8;
}

// ============================================
// أسعار العملات
// ============================================
async function fetchCurrencyRates() {
  try {
    const res = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json');
    const data = await res.json();
    const rates = data.usd;

    const tryRate = rates.try;
    const eurRate = rates.eur;
    const sarRate = rates.sar;
    const sypRate = rates.syp || 13000;

    return {
      usdToTry: tryRate.toFixed(2),
      eurToTry: (tryRate / eurRate).toFixed(2),
      usdToSar: sarRate.toFixed(2),
      usdToSyp: sypRate.toFixed(0),
      sarToSyp: (sypRate / sarRate).toFixed(0)
    };
  } catch (error) {
    console.error('فشل جلب أسعار العملات:', error);
    return null;
  }
}

function renderCurrencyCard(rates) {
  const container = document.getElementById('currencyCardContainer');
  if (!container) return;
  if (!rates) { container.innerHTML = '<div class="error-box">تعذر جلب أسعار العملات.</div>'; return; }

  const formatNum = (num) => Number(num).toLocaleString('en-US');

  container.innerHTML = `
    <div class="currency-card">
      <div class="currency-title">💱 أسعار العملات اليوم</div>
      <div class="currency-grid">
        <div class="currency-item"><span class="currency-pair">1 دولار أمريكي</span><span class="currency-value">${rates.usdToTry} ₺</span></div>
        <div class="currency-item"><span class="currency-pair">1 يورو</span><span class="currency-value">${rates.eurToTry} ₺</span></div>
        <div class="currency-item"><span class="currency-pair">1 دولار أمريكي</span><span class="currency-value">${rates.usdToSar} ﷼</span></div>
        <div class="currency-item"><span class="currency-pair">1 دولار أمريكي</span><span class="currency-value">${formatNum(rates.usdToSyp)} ل.س</span></div>
        <div class="currency-item"><span class="currency-pair">1 ريال سعودي</span><span class="currency-value">${formatNum(rates.sarToSyp)} ل.س</span></div>
      </div>
      <div class="currency-note">* أسعار الليرة السورية تقديرية (السوق الموازي).</div>
    </div>`;
}

// ============================================
// التحديث الرئيسي
// ============================================
async function renderApp() {
  const container = document.getElementById('cardsContainer');
  try {
    const [weatherIstanbul, weatherAleppo] = await Promise.all([
      fetchWeather(LOCATIONS.istanbul.lat, LOCATIONS.istanbul.lon, LOCATIONS.istanbul.timezone),
      fetchWeather(LOCATIONS.aleppo.lat, LOCATIONS.aleppo.lon, LOCATIONS.aleppo.timezone)
    ]);

    const prayersIstanbul = getPrayerTimes(LOCATIONS.istanbul.lat, LOCATIONS.istanbul.lon, LOCATIONS.istanbul.prayerMethod, LOCATIONS.istanbul.timezone);
    const prayersAleppo = getPrayerTimes(LOCATIONS.aleppo.lat, LOCATIONS.aleppo.lon, LOCATIONS.aleppo.prayerMethod, LOCATIONS.aleppo.timezone);

    const istanbulSecondary = getTimeInZone(new Date(), LOCATIONS.aleppo.timezone);
    const istanbulCard = buildCard(LOCATIONS.istanbul, weatherIstanbul, prayersIstanbul, LOCATIONS.aleppo.tzLabel, istanbulSecondary);

    const aleppoSecondary = getTimeInZone(new Date(), LOCATIONS.istanbul.timezone);
    const aleppoCard = buildCard(LOCATIONS.aleppo, weatherAleppo, prayersAleppo, LOCATIONS.istanbul.tzLabel, aleppoSecondary);

    let userCard = '';
    if (userLocation) {
      try {
        // تحديد ما إذا كان الموقع في سوريا أو تركيا لاختيار طريقة الحساب المناسبة
        const syrianCity = detectSyrianCity(userLocation.lat, userLocation.lon);
        let method = 'MuslimWorldLeague';
        let locName = 'موقعي الحالي';
        let emoji = '📍';

        if (syrianCity) {
          method = 'MuslimWorldLeague';
          locName = syrianCity + ' (موقعك)';
          emoji = '🇸🇾';
        } else if (isInTurkey(userLocation.lat, userLocation.lon)) {
          method = 'Turkey';
          locName = 'موقعك في تركيا';
          emoji = '🇹🇷';
        } else {
          method = 'MuslimWorldLeague';
        }

        const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const weatherUser = await fetchWeather(userLocation.lat, userLocation.lon, userTz);
        const prayersUser = getPrayerTimes(userLocation.lat, userLocation.lon, method, userTz);
        const userSecondary = getTimeInZone(new Date(), LOCATIONS.aleppo.timezone);
        
        const userLocationObj = { name: locName, emoji: emoji, timezone: userTz, tzLabel: 'بتوقيتك المحلي' };
        userCard = buildCard(userLocationObj, weatherUser, prayersUser, LOCATIONS.aleppo.tzLabel, userSecondary);
      } catch (err) {
        userCard = `<div class="card"><div class="card-header"><div class="card-title">📍 موقعي الحالي</div></div><div class="error-box">تعذّر جلب بيانات موقعك: ${err.message}</div></div>`;
      }
    } else {
      userCard = `<div class="card"><div class="card-header"><div class="card-title">📍 موقعي الحالي</div></div><div class="error-box">الرجاء السماح بالوصول إلى الموقع لعرض بطاقتك.</div></div>`;
    }

    container.innerHTML = istanbulCard + aleppoCard + userCard;
  } catch (err) {
    container.innerHTML = `<div class="error-box">حدث خطأ: ${err.message}</div>`;
    console.error(err);
  }
}

// ============================================
// الإقلاع
// ============================================
async function init() {
  const container = document.getElementById('cardsContainer');
  container.innerHTML = '<div class="loading">⏳ جاري تحميل البيانات...</div>';

  try { userLocation = await getUserLocation(); } catch (err) { console.warn('تعذّر الحصول على الموقع:', err.message); userLocation = null; }

  await renderApp();
  const currencyRates = await fetchCurrencyRates();
  renderCurrencyCard(currencyRates);

  setInterval(async () => {
    await renderApp();
    const newRates = await fetchCurrencyRates();
    renderCurrencyCard(newRates);
  }, 60 * 1000);
}

document.addEventListener('DOMContentLoaded', init);
