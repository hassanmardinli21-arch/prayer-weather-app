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
// أسعار العملات
// ============================================
async function fetchCurrencyRates() {
  try {
    const res = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json');
    const data = await res.json();
    const rates = data.usd;

    const tryRate = rates.try; // ليرة تركية
    const eurRate = rates.eur; // يورو
    const sarRate = rates.sar; // ريال سعودي
    const sypRate = rates.syp || 13000; // ليرة سورية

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
        const weatherUser = await fetchWeather(userLocation.lat, userLocation.lon, Intl.DateTimeFormat().resolvedOptions().timeZone);
        const prayersUser = getPrayerTimes(userLocation.lat, userLocation.lon, 'MuslimWorldLeague', Intl.DateTimeFormat().resolvedOptions().timeZone);
        const userSecondary = getTimeInZone(new Date(), LOCATIONS.aleppo.timezone);
        
        const userLocationObj = { name: 'موقعي الحالي', emoji: '📍', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, tzLabel: 'بتوقيتك المحلي' };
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

  // تحديث تلقائي كل دقيقة
  setInterval(async () => {
    await renderApp();
    const newRates = await fetchCurrencyRates();
    renderCurrencyCard(newRates);
  }, 60 * 1000);
}

document.addEventListener('DOMContentLoaded', init);

// ============================================
// إضافة لوحة الألوان (آمنة ومستقلة تماماً)
// ============================================
// ============================================
// إضافة لوحة الألوان (تطبيق مباشر للألوان)
// ============================================
(function() {
  window.addEventListener('load', () => {
    const predefinedThemes = [
      { name: 'كريمي وذهبي', bg: '#302116', card: '#fff6df', border: '#b69a59', text: '#382719', textMuted: '#806b4d', accent: '#8b6235', gold: '#c6a85d' },
      { name: 'أزرق ليلي', bg: '#0f172a', card: '#f8fafc', border: '#94a3b8', text: '#1e293b', textMuted: '#64748b', accent: '#3b82f6', gold: '#60a5fa' },
      { name: 'أخضر زمردي', bg: '#064e3b', card: '#f0fdf4', border: '#86efac', text: '#064e3b', textMuted: '#4b5563', accent: '#10b981', gold: '#34d399' },
      { name: 'بنفسجي ملكي', bg: '#2e1065', card: '#faf5ff', border: '#d8b4fe', text: '#4c1d95', textMuted: '#6b7280', accent: '#8b5cf6', gold: '#a78bfa' },
      { name: 'وردي ناعم', bg: '#831843', card: '#fff1f2', border: '#fda4af', text: '#881337', textMuted: '#6b7280', accent: '#ec4899', gold: '#f472b6' },
      { name: 'داكن كلاسيكي', bg: '#111827', card: '#374151', border: '#4b5563', text: '#f3f4f6', textMuted: '#9ca3af', accent: '#f59e0b', gold: '#fbbf24' }
    ];

    // دالة تطبيق الثيم مباشرة على العناصر لضمان التغيير
    function applyTheme(theme) {
      // 1. تغيير المتغيرات (لمن يستخدمها)
      const root = document.documentElement;
      root.style.setProperty('--bg', theme.bg);
      root.style.setProperty('--bg-soft', theme.bg);
      root.style.setProperty('--card-bg', theme.card);
      root.style.setProperty('--card-border', theme.border);
      root.style.setProperty('--text', theme.text);
      root.style.setProperty('--text-muted', theme.textMuted);
      root.style.setProperty('--accent', theme.accent);
      root.style.setProperty('--gold', theme.gold);

      // 2. تغيير الخلفية الرئيسية للصفحة
      document.body.style.setProperty('background', `linear-gradient(135deg, ${theme.bg} 0%, ${theme.bg} 100%)`, 'important');
      document.body.style.setProperty('color', theme.text, 'important');

      // 3. تغيير البطاقات والهيدر والفوتر
      const cards = document.querySelectorAll('.card, .currency-card, .app-header, .app-footer, .currency-wrapper');
      cards.forEach(el => {
        el.style.setProperty('background', theme.card, 'important');
        el.style.setProperty('border-color', theme.border, 'important');
        el.style.setProperty('color', theme.text, 'important');
      });

      // 4. تغيير النصوص والعناوين
      const texts = document.querySelectorAll('h1, h2, h3, .card-title, .currency-title, .time-main, .weather-temp, .prayer-title');
      texts.forEach(el => {
        el.style.setProperty('color', theme.accent, 'important');
      });

      // 5. تغيير النصوص الثانوية
      const mutedTexts = document.querySelectorAll('.subtitle, .time-label, .time-secondary, .date-line, .weather-desc, .prayer-item .name, .currency-pair');
      mutedTexts.forEach(el => {
        el.style.setProperty('color', theme.textMuted, 'important');
      });

      // 6. تغيير الصناديق الداخلية (مثل وقت الصلاة والطقس)
      const boxes = document.querySelectorAll('.card-time, .date-block, .weather-block, .prayer-block, .currency-item');
      boxes.forEach(el => {
        el.style.setProperty('background', theme.bg + '20', 'important'); // لون شفاف قليلاً
        el.style.setProperty('border-color', theme.border, 'important');
      });

      // 7. تغيير الحدود
      const borders = document.querySelectorAll('.card-header');
      borders.forEach(el => {
        el.style.setProperty('border-bottom-color', theme.border, 'important');
      });

      // حفظ الثيم
      localStorage.setItem('appTheme', JSON.stringify(theme));
    }

    function initThemePanel() {
      if (document.getElementById('themeToggleBtn')) return;

      // زر اللوحة
      const toggleBtn = document.createElement('button');
      toggleBtn.id = 'themeToggleBtn';
      toggleBtn.innerHTML = '🎨';
      toggleBtn.style.cssText = `
        position: fixed; bottom: 20px; left: 20px; width: 55px; height: 55px;
        border-radius: 50%; background: #8b6235; color: #fff;
        border: 2px solid #c6a85d; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        display: flex; align-items: center; justify-content: center;
        font-size: 24px; z-index: 9999; transition: transform 0.2s;
      `;
      document.body.appendChild(toggleBtn);

      // الخلفية المعتمة
      const overlay = document.createElement('div');
      overlay.id = 'themeOverlay';
      overlay.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.5); z-index: 9998; display: none;
        opacity: 0; transition: opacity 0.3s; backdrop-filter: blur(3px);
      `;
      document.body.appendChild(overlay);

      // اللوحة
      const panel = document.createElement('div');
      panel.id = 'themePanel';
      panel.style.cssText = `
        position: fixed; top: 0; left: -340px; width: 320px; height: 100vh;
        background: #fff6df; color: #382719; box-shadow: 2px 0 15px rgba(0,0,0,0.3);
        z-index: 9999; transition: left 0.3s ease-in-out; overflow-y: auto;
        padding: 20px; border-right: 1px solid #b69a59; font-family: 'Cairo', sans-serif;
      `;
      panel.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; padding-bottom:10px; border-bottom:2px solid #c6a85d;">
          <h2 style="font-size:1.1rem; margin:0; color:#382719;">🎨 ألوان التطبيق</h2>
          <button id="closePanelBtn" style="background:none; border:none; font-size:1.5rem; cursor:pointer; color:#382719;">✕</button>
        </div>
        <div style="font-size:0.9rem; font-weight:700; margin:15px 0 10px 0; color:#806b4d;">ثيمات جاهزة:</div>
        <div id="themesGrid" style="display:grid; grid-template-columns:repeat(2, 1fr); gap:10px;"></div>
      `;
      document.body.appendChild(panel);

      // أزرار الثيمات
      const themesGrid = panel.querySelector('#themesGrid');
      predefinedThemes.forEach((theme) => {
        const swatch = document.createElement('div');
        swatch.style.cssText = `
          height: 60px; border-radius: 8px; cursor: pointer; display: flex;
          align-items: center; justify-content: center; font-size: 0.8rem; font-weight: bold;
          color: #fff;
          background: linear-gradient(135deg, ${theme.accent} 50%, ${theme.bg} 50%);
          text-shadow: 0 1px 2px rgba(0,0,0,0.8); transition: transform 0.2s; border: 1px solid rgba(255,255,255,0.2);
        `;
        swatch.innerText = theme.name;
        
        swatch.onmouseenter = () => swatch.style.transform = 'scale(1.05)';
        swatch.onmouseleave = () => swatch.style.transform = 'scale(1)';
        
        swatch.addEventListener('click', () => {
          applyTheme(theme);
          Array.from(themesGrid.children).forEach(c => c.style.border = '1px solid rgba(255,255,255,0.2)');
          swatch.style.border = '2px solid #fff';
        });
        themesGrid.appendChild(swatch);
      });

      // فتح وإغلاق
      toggleBtn.addEventListener('click', () => {
        panel.style.left = '0';
        overlay.style.display = 'block';
        setTimeout(() => overlay.style.opacity = '1', 10);
      });

      const closePanel = () => {
        panel.style.left = '-340px';
        overlay.style.opacity = '0';
        setTimeout(() => overlay.style.display = 'none', 300);
      };

      panel.querySelector('#closePanelBtn').addEventListener('click', closePanel);
      overlay.addEventListener('click', closePanel);

      // استرجاع الثيم المحفوظ أو تطبيق الافتراضي
      const savedTheme = localStorage.getItem('appTheme');
      if (savedTheme) {
        applyTheme(JSON.parse(savedTheme));
      } else {
        applyTheme(predefinedThemes[0]);
      }
    }

    initThemePanel();
  });
})();
