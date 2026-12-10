// =========================================================
// 1. إعدادات لوحة الألوان (Theme Switcher)
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
  // تعريف الثيمات بناءً على متغيرات ملف style.css
  const predefinedThemes = [
    { 
      name: 'كريمي وذهبي', 
      vars: { '--bg': '#302116', '--bg-soft': '#3b291b', '--card-bg': '#fff6df', '--card-border': '#b69a59', '--text': '#382719', '--text-muted': '#806b4d', '--accent': '#8b6235', '--gold': '#c6a85d', '--cream': '#f5e7bd' } 
    },
    { 
      name: 'أزرق ليلي', 
      vars: { '--bg': '#0f172a', '--bg-soft': '#1e293b', '--card-bg': '#f8fafc', '--card-border': '#94a3b8', '--text': '#1e293b', '--text-muted': '#64748b', '--accent': '#3b82f6', '--gold': '#60a5fa', '--cream': '#dbeafe' } 
    },
    { 
      name: 'أخضر زمردي', 
      vars: { '--bg': '#064e3b', '--bg-soft': '#065f46', '--card-bg': '#f0fdf4', '--card-border': '#86efac', '--text': '#064e3b', '--text-muted': '#4b5563', '--accent': '#10b981', '--gold': '#34d399', '--cream': '#d1fae5' } 
    },
    { 
      name: 'بنفسجي ملكي', 
      vars: { '--bg': '#2e1065', '--bg-soft': '#4c1d95', '--card-bg': '#faf5ff', '--card-border': '#d8b4fe', '--text': '#4c1d95', '--text-muted': '#6b7280', '--accent': '#8b5cf6', '--gold': '#a78bfa', '--cream': '#ede9fe' } 
    },
    { 
      name: 'وردي ناعم', 
      vars: { '--bg': '#831843', '--bg-soft': '#9d174d', '--card-bg': '#fff1f2', '--card-border': '#fda4af', '--text': '#881337', '--text-muted': '#6b7280', '--accent': '#ec4899', '--gold': '#f472b6', '--cream': '#fce7f3' } 
    },
    { 
      name: 'داكن كلاسيكي', 
      vars: { '--bg': '#111827', '--bg-soft': '#1f2937', '--card-bg': '#374151', '--card-border': '#4b5563', '--text': '#f3f4f6', '--text-muted': '#9ca3af', '--accent': '#f59e0b', '--gold': '#fbbf24', '--cream': '#fde68a' } 
    }
  ];

  const root = document.documentElement;

  // دالة تطبيق الثيم
  function applyTheme(themeVars) {
    for (const [key, value] of Object.entries(themeVars)) {
      root.style.setProperty(key, value);
    }
    localStorage.setItem('appThemeVars', JSON.stringify(themeVars));
  }

  // دالة إنشاء واجهة اللوحة وحقنها في الصفحة
  function initThemePanel() {
    // 1. إنشاء زر فتح اللوحة
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'themeToggleBtn';
    toggleBtn.innerHTML = '🎨';
    toggleBtn.title = 'تغيير الألوان';
    toggleBtn.style.cssText = `
      position: fixed; bottom: 20px; left: 20px; width: 55px; height: 55px;
      border-radius: 50%; background: var(--accent); color: #fff;
      border: 2px solid var(--gold); cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      display: flex; align-items: center; justify-content: center;
      font-size: 24px; z-index: 9999; transition: transform 0.2s;
    `;
    document.body.appendChild(toggleBtn);

    // 2. إنشاء الخلفية المعتمة
    const overlay = document.createElement('div');
    overlay.id = 'themeOverlay';
    overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.5); z-index: 9998; display: none;
      opacity: 0; transition: opacity 0.3s; backdrop-filter: blur(3px);
    `;
    document.body.appendChild(overlay);

    // 3. إنشاء اللوحة الجانبية
    const panel = document.createElement('div');
    panel.id = 'themePanel';
    panel.style.cssText = `
      position: fixed; top: 0; left: -340px; width: 320px; height: 100vh;
      background: var(--card-bg); color: var(--text); box-shadow: 2px 0 15px rgba(0,0,0,0.3);
      z-index: 9999; transition: left 0.3s ease-in-out; overflow-y: auto;
      padding: 20px; border-right: 1px solid var(--card-border); font-family: 'Cairo', sans-serif;
    `;
    panel.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px; padding-bottom:10px; border-bottom:2px solid var(--gold);">
        <h2 style="font-size:1.1rem; margin:0; color:var(--text);">🎨 ألوان التطبيق</h2>
        <button id="closePanelBtn" style="background:none; border:none; font-size:1.5rem; cursor:pointer; color:var(--text);">✕</button>
      </div>
      <div style="font-size:0.9rem; font-weight:700; margin:15px 0 10px 0; color:var(--text-muted);">ثيمات جاهزة:</div>
      <div id="themesGrid" style="display:grid; grid-template-columns:repeat(2, 1fr); gap:10px;"></div>
    `;
    document.body.appendChild(panel);

    // 4. توليد أزرار الثيمات
    const themesGrid = panel.querySelector('#themesGrid');
    predefinedThemes.forEach((theme) => {
      const swatch = document.createElement('div');
      swatch.style.cssText = `
        height: 60px; border-radius: 8px; cursor: pointer; display: flex;
        align-items: center; justify-content: center; font-size: 0.8rem; font-weight: bold;
        color: ${theme.vars['--bg'] === '#111827' ? '#fff' : theme.vars['--card-bg']};
        background: linear-gradient(135deg, ${theme.vars['--accent']} 50%, ${theme.vars['--bg']} 50%);
        text-shadow: 0 1px 2px rgba(0,0,0,0.5); transition: transform 0.2s; border: 1px solid rgba(255,255,255,0.2);
      `;
      swatch.innerText = theme.name;
      
      swatch.onmouseenter = () => swatch.style.transform = 'scale(1.05)';
      swatch.onmouseleave = () => swatch.style.transform = 'scale(1)';
      
      swatch.addEventListener('click', () => {
        applyTheme(theme.vars);
        // تحديث حالة التحديد
        Array.from(themesGrid.children).forEach(c => c.style.border = '1px solid rgba(255,255,255,0.2)');
        swatch.style.border = '2px solid var(--gold)';
      });
      themesGrid.appendChild(swatch);
    });

    // 5. أحداث الفتح والإغلاق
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

    // 6. استرجاع الثيم المحفوظ
    const savedVars = localStorage.getItem('appThemeVars');
    if (savedVars) {
      applyTheme(JSON.parse(savedVars));
    }
  }

  // تشغيل لوحة الألوان
  initThemePanel();
});


// =========================================================
// 2. كود التطبيق الأصلي الخاص بك (الصلاة، الطقس، العملات)
// =========================================================
// (ضع هنا باقي الكود الأصلي الخاص بك الذي يجلب البيانات من APIs)
// ملاحظة: لقد تركت هذا القسم فارغاً لأنك لم ترفقه، ولكن لوحة الألوان
// ستعمل بمجرد إضافتها في أعلى الملف.

// ... (باقي دوال جلب الطقس والصلاة والعملات الخاصة بك توضع هنا) ...
