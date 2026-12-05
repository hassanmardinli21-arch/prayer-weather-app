// ============================================
// جلب وعرض أسعار العملات
// ============================================
async function fetchCurrencyRates() {
  try {
    // استخدام API مجاني لتحديث العملات يومياً
    const res = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json');
    const data = await res.json();
    const rates = data.usd;

    // أسعار العملات الأساسية (مقابل 1 دولار)
    const tryRate = rates.try;   // ليرة تركية
    const eurRate = rates.eur;   // يورو
    const sarRate = rates.sar;   // ريال سعودي
    // ملاحظة: API قد لا يحتوي على SYP بدقة، نضع قيمة افتراضية للسوق الموازي
    const sypRate = rates.syp || 13000; // يمكنك تعديل هذا الرقم لاحقاً

    // الحسابات المطلوبة
    return {
      usdToTry: tryRate.toFixed(2),          // 1 دولار = X ليرة تركية
      eurToTry: (tryRate / eurRate).toFixed(2),  // 1 يورو = Y ليرة تركية
      usdToSar: sarRate.toFixed(2),          // 1 دولار = Z ريال
      sarToSyp: (sypRate / sarRate).toFixed(0), // 1 ريال = W ليرة سورية
      usdToSyp: sypRate.toFixed(0)           // 1 دولار = V ليرة سورية
    };
  } catch (error) {
    console.error('فشل جلب أسعار العملات:', error);
    return null;
  }
}

function renderCurrencyCard(rates) {
  const container = document.getElementById('currencyCardContainer');
  if (!container) return;

  if (!rates) {
    container.innerHTML = '<div class="error-box">تعذر جلب أسعار العملات حالياً.</div>';
    return;
  }

  // تنسيق الأرقام بفواصل الآلاف
  const formatNum = (num) => Number(num).toLocaleString('en-US');

  container.innerHTML = `
    <div class="currency-card">
      <div class="currency-title">💱 أسعار العملات اليوم</div>
      <div class="currency-grid">
        <div class="currency-item">
          <span class="currency-pair">1 دولار أمريكي</span>
          <span class="currency-value">${rates.usdToTry} ₺</span>
        </div>
        <div class="currency-item">
          <span class="currency-pair">1 يورو</span>
          <span class="currency-value">${rates.eurToTry} ₺</span>
        </div>
        <div class="currency-item">
          <span class="currency-pair">1 دولار أمريكي</span>
          <span class="currency-value">${rates.usdToSar} ﷼</span>
        </div>
        <div class="currency-item">
          <span class="currency-pair">1 دولار أمريكي</span>
          <span class="currency-value">${formatNum(rates.usdToSyp)} ل.س</span>
        </div>
        <div class="currency-item">
          <span class="currency-pair">1 ريال سعودي</span>
          <span class="currency-value">${formatNum(rates.sarToSyp)} ل.س</span>
        </div>
      </div>
      <div class="currency-note">
        * أسعار الليرة السورية تقديرية (السوق الموازي)، وتتحدث يومياً.
      </div>
    </div>
  `;
}
