const storage = {
  // localStorage throws in some private modes; the page must still work.
  get: key => { try { return localStorage.getItem(key); } catch { return null; } },
  set: (key, value) => { try { localStorage.setItem(key, value); } catch {} },
};

// Each timeline dot toggles its card's details.
function initTimeline() {
  document.querySelectorAll('.job').forEach((job, i) => {
    const more = job.querySelector('.more');
    if (!more) return;
    more.id = `job-more-${i}`;
    job.querySelector('h3').id = `job-title-${i}`;
    job.querySelector('.when').id = `job-when-${i}`;
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'dot';
    dot.setAttribute('aria-controls', more.id);
    dot.setAttribute('aria-expanded', 'true');
    // Read as "Details, <job title>, <dates>": two jobs share a title, the dates tell them apart.
    dot.setAttribute('aria-labelledby', `job-dot-${i} job-title-${i} job-when-${i}`);
    dot.innerHTML = `<span class="sr" id="job-dot-${i}" data-i18n="t_more">Details</span>`;
    dot.addEventListener('click', () => {
      const open = !job.classList.toggle('collapsed');
      dot.setAttribute('aria-expanded', open);
      more.inert = !open;
    });
    job.prepend(dot);
  });
}

// Marks the top bar once the page is scrolled, so CSS can fade its surface in.
function initTopbar() {
  const bar = document.querySelector('.topbar');
  const sentinel = document.createElement('div');
  sentinel.setAttribute('aria-hidden', 'true');
  document.body.prepend(sentinel);
  new IntersectionObserver(([entry]) => bar.classList.toggle('scrolled', !entry.isIntersecting))
    .observe(sentinel);
}

// English comes from the HTML itself, captured the first time a node is translated,
// so nodes added by other scripts work no matter when they were added.
// Other languages are fetched only when chosen, so English visitors never download them.
function initI18n() {
  const buttons = document.querySelectorAll('.langs button');
  const supported = [...buttons].map(b => b.dataset.lang);
  let translations;
  let requested;
  // What gets translated: element text, and screen-reader labels.
  const targets = [
    { selector: '[data-i18n]', key: n => n.dataset.i18n, english: {},
      get: n => n.innerHTML, set: (n, v) => { n.innerHTML = v; } },
    { selector: '[data-i18n-aria]', key: n => n.dataset.i18nAria, english: {},
      get: n => n.getAttribute('aria-label'), set: (n, v) => n.setAttribute('aria-label', v) },
  ];

  async function setLang(lang) {
    if (!supported.includes(lang)) lang = 'en';
    requested = lang;
    if (lang !== 'en') {
      try {
        translations ??= (await import('./i18n.js')).translations;
      } catch (error) {
        console.warn('Translations failed to load; staying on the current language.', error);
        return; // the next click retries
      }
    }
    if (lang !== requested) return; // a later click won while the translations loaded
    for (const { selector, key: keyOf, english, get, set } of targets) {
      const dict = lang === 'en' ? english : translations[lang];
      document.querySelectorAll(selector).forEach(node => {
        const key = keyOf(node);
        english[key] ??= get(node);
        set(node, dict[key] ?? english[key]);
      });
    }
    document.documentElement.lang = lang;
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
    storage.set('lang', lang);
  }

  buttons.forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  setLang(storage.get('lang') || navigator.language.slice(0, 2));
}

initTopbar();
initTimeline();
initI18n();
