/* NakhLink — language support (English / Arabic, with right-to-left layout)
 *
 * NL.t('English text with {vars}', { vars }) returns the text in the current
 * language. Arabic translations live in js/lang-ar.js, keyed by the English
 * text. Missing keys fall back to English, and tests/i18n.test.js lists any.
 */
(function () {
  const NL = (window.NL = window.NL || {});
  NL.dict = NL.dict || { ar: {} };

  let lang = 'en';
  try { const s = JSON.parse(localStorage.getItem('nakhlink.v1') || '{}'); if (s.lang) lang = s.lang; } catch (e) {}

  const fill = (s, v) => (v ? s.replace(/\{(\w+)\}/g, (m, k) => (v[k] === undefined ? m : typeof v[k] === 'object' ? NL.tx(v[k]) : v[k])) : s);

  NL.t = (key, vars) => {
    if (key == null) return '';
    const tr = lang !== 'en' && NL.dict[lang] ? NL.dict[lang][key] : null;
    return fill(tr || key, vars);
  };
  // Translate a message object { k, v } produced by the simulator
  NL.tx = (m) => (m && typeof m === 'object' ? NL.t(m.k, m.v) : NL.t(m));

  NL.lang = () => lang;
  NL.isRTL = () => lang === 'ar';
  NL.setLang = (l) => {
    lang = l === 'ar' ? 'ar' : 'en';
    if (NL.store) NL.store.set('lang', lang);
    NL.applyLang();
  };
  NL.applyLang = () => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  };
  NL.locale = () => (lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB');
  NL.applyLang();
})();
