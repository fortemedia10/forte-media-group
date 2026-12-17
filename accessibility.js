/* Site-local preferences. Each site retains its own motion controls. */
(() => {
  'use strict';
  const site = document.currentScript.dataset.site;
  const statement = document.body.classList.contains('statement');
  const key = site + '-accessibility-v1';
  const root = document.documentElement;
  const sizes = [90, 100, 110, 125, 150, 175, 200];
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const motionButton = document.getElementById('motion');
  const features = [
    ['contrast','ניגודיות גבוהה'],
    ['spacing','ריווח שורות'],
    ['links','הדגשת קישורים'],
    ['focus','הבלטת המיקוד במקלדת'],
    ['still','הפחתת תנועה']
  ];
  const defaults = () => ({
    size: 100, contrast: false, spacing: false, links: false, focus: false,
    still: motionQuery.matches
  });
  let prefs;
  function readSettings() {
    prefs = defaults();
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved && sizes.includes(saved.size)) prefs.size = saved.size;
      for (const [id] of features) {
        if (typeof saved?.[id] === 'boolean') prefs[id] = saved[id];
      }
    } catch { /* Settings can still be used without persistent storage. */ }
    if (motionButton) prefs.still = root.classList.contains('paused');

    if (statement && site === 'forte') {
      try { prefs.still = JSON.parse(localStorage.getItem('forte-paused')) ?? motionQuery.matches; } catch {}
    }
  }
  readSettings();
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.id = 'access-open';
  launcher.setAttribute('aria-haspopup','dialog');
  launcher.setAttribute('aria-controls','access-panel');
  launcher.setAttribute('aria-expanded','false');
  launcher.setAttribute('aria-label','פתיחת תפריט נגישות');
  launcher.innerHTML = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
      <circle cx="16" cy="6.2" r="3.25" fill="currentColor" stroke="none"/>
      <path stroke-width="3.3" d="M5.6 10.5Q16 14.4 26.4 10.5M16 12.8v6.1m-5.5 9.4 5.5-9.4 5.5 9.4"/>
      <path stroke-width="5.5" d="M16 13.3v5.2"/>
    </svg><span>נגישות</span>`;
  const panel = document.createElement('dialog');
  panel.id = 'access-panel';
  panel.dir = 'rtl';
  panel.setAttribute('aria-labelledby','access-title');
  panel.innerHTML = `
    <div class="acc-title">
      <h2 id="access-title">תפריט נגישות</h2>
      <button type="button" class="acc-close" autofocus aria-label="סגירת תפריט הנגישות"><svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="m6 6 12 12M18 6 6 18"/></svg></button>
    </div>
    <div class="acc-resources">
      <a href="${statement?'index.html':'accessibility.html'}">${statement?'חזרה לדף הבית':'הצהרת נגישות'}</a>
      <a href="${statement?'':'accessibility.html'}#report">דיווח על קושי</a>
    </div>
    <div class="acc-options">
      <div class="acc-size" role="group" aria-labelledby="access-text">
        <span id="access-text">גודל הטקסט</span>
        <div class="acc-scale" dir="ltr">
          <button type="button" aria-label="הקטנת הטקסט" data-step="-1">−</button>
          <output dir="ltr" aria-live="polite" aria-atomic="true" aria-label="גודל הטקסט באחוזים"></output>
          <button type="button" aria-label="הגדלת הטקסט" data-step="1">+</button>
        </div>
      </div>
      ${features.map(([id, label]) => `<button type="button" role="switch" class="acc-option" data-option="${id}" aria-checked="false"><span>${label}</span><span class="acc-indicator" aria-hidden="true"></span></button>`).join('')}
    </div>
    <div class="acc-actions">
      <button class="acc-done" type="button">סיום</button>
      <button type="button" class="acc-reset">איפוס הגדרות</button>
    </div>
    <div class="acc-status" role="status"></div>`;
  document.querySelector('.skip').after(launcher);
  document.body.append(panel);
  const readout = panel.querySelector('output');
  const steps = [...panel.querySelectorAll('[data-step]')];
  const switches = [...panel.querySelectorAll('[data-option]')];
  const status = panel.querySelector('.acc-status');

  function render() {
    if (prefs.size === 100) root.style.removeProperty('--access-factor');
    else root.style.setProperty('--access-factor', String(prefs.size / 100));
    if (prefs.size === 100) root.style.removeProperty('--access-font');
    else root.style.setProperty('--access-font', prefs.size + '%');
    root.classList.toggle('acc-resized', prefs.size !== 100);
    root.classList.toggle('acc-large', prefs.size > 100);
    root.classList.toggle('acc-xl', prefs.size >= 150);
    for (const button of switches) {
      const id = button.dataset.option;
      root.classList.toggle('acc-' + id, prefs[id]);
      button.setAttribute('aria-checked', String(prefs[id]));
    }
    if (readout.textContent !== prefs.size + '%') readout.textContent = prefs.size + '%';
    for (const step of steps) {
      const target = sizes.indexOf(prefs.size) + Number(step.dataset.step);
      step.setAttribute('aria-disabled',String(target < 0 || target >= sizes.length));
    }
    if (!motionButton) root.classList.toggle('acc-motion-allowed', !prefs.still);
  }
  function save() {
    try {
      const data = {...prefs};
      // Forte already persists this independently. Otherwise keep following the OS by default.
      if (motionButton || prefs.still === motionQuery.matches) delete data.still;
      localStorage.setItem(key, JSON.stringify(data));
    } catch { /* Storage is optional. */ }
  }
  function setMotion(on) {
    prefs.still = on;
    if (statement && site === 'forte') {
      try { localStorage.setItem('forte-paused', JSON.stringify(on)); } catch {}
    }
    if (motionButton && root.classList.contains('paused') !== on) motionButton.click();
  }
  if (motionButton) {
    new MutationObserver(() => {
      const on = root.classList.contains('paused');
      if (on !== prefs.still) { prefs.still = on; render(); }
    }).observe(motionButton, {attributes:true, attributeFilter:['aria-pressed']});
  } else {
    motionQuery.addEventListener('change', ev => { prefs.still = ev.matches; render(); save(); });
  }
  for (const step of steps) step.addEventListener('click', () => {
    if (step.getAttribute('aria-disabled') === 'true') return;
    prefs.size = sizes[sizes.indexOf(prefs.size) + Number(step.dataset.step)];
    status.textContent = '';
    render();
    save();
  });
  for (const button of switches) button.addEventListener('click', () => {
    const id = button.dataset.option;
    if (id === 'still') setMotion(!prefs.still);
    else prefs[id] = !prefs[id];
    status.textContent = '';
    render();
    save();
  });
  panel.querySelector('.acc-reset').addEventListener('click', () => {
    prefs = defaults();
    setMotion(prefs.still);
    try {
      localStorage.removeItem(key);
      if (site === 'forte') localStorage.removeItem('forte-paused');
    } catch {}
    render();
    status.textContent = 'הגדרות הנגישות אופסו.';
  });
  let focusReport = false;
  if (statement) panel.querySelector('a[href="#report"]').addEventListener('click', event => {
    event.preventDefault();
    focusReport = true;
    panel.close();
  });
  window.addEventListener('pageshow', ev => {
    if (!ev.persisted) return;
    if (panel.open) panel.close();
    readSettings();
    if (motionButton) {
      try { setMotion(JSON.parse(localStorage.getItem('forte-paused')) ?? motionQuery.matches); } catch {}
    }
    render();
  });
  launcher.addEventListener('click', () => {
    if (panel.open) return;
    status.textContent = '';
    launcher.setAttribute('aria-expanded','true');
    panel.showModal();
    panel.scrollTop = 0;
    panel.querySelector('.acc-close').focus({preventScroll:true});
  });
  for (const button of panel.querySelectorAll('.acc-close,.acc-done')) {
    button.addEventListener('click', () => panel.close());
  }
  panel.addEventListener('click', e => {
    if (e.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) panel.close();
  });
  panel.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return;
    const first = panel.querySelector('.acc-close');
    const last = panel.querySelector('.acc-reset');
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  panel.addEventListener('close', () => {
    launcher.setAttribute('aria-expanded','false');
    if (focusReport) {
      focusReport = false;
      document.getElementById('report').focus({preventScroll:true});
      document.getElementById('report').scrollIntoView({block:'start'});
    } else launcher.focus({preventScroll:true});
  });
  // Re-use the original cells so the compact comparison cannot drift from its source.
  const table = document.querySelector('#compare table');
  if (table) {
    const compact = document.createElement('div');
    compact.className = 'acc-comparison';
    for (const row of table.querySelectorAll('tbody tr,tfoot tr')) {
      const heading = document.createElement('h3');
      heading.textContent = row.cells[0].textContent;
      compact.append(heading);
      const list = document.createElement('dl');
      for (let column = 1; column < row.cells.length; column++) {
        const item = document.createElement('div');
        const title = document.createElement('dt');
        const value = document.createElement('dd');
        title.append(table.tHead.rows[0].cells[column].firstElementChild.cloneNode(true));
        for (const child of row.cells[column].childNodes) value.append(child.cloneNode(true));
        item.append(title, value);
        list.append(item);
      }
      compact.append(list);
    }
    table.parentElement.before(compact);
  }
  // Keep the floating control clear of the current keyboard target.
  function avoidOverlap(){
    const el=document.activeElement;
    if (!el || el===launcher || el===document.body || el.closest('dialog,header') || el.tabIndex < 0) {
      launcher.classList.remove('acc-moved');return;
    }
    const r=el.getBoundingClientRect();
    const l=launcher.getBoundingClientRect();
    launcher.classList.toggle('acc-moved', r.left < l.width+32 && r.bottom>l.top-8 && r.width<innerWidth-l.width-32);
    if (r.left < l.width+32 && r.bottom>l.top-8 && r.width>=innerWidth-l.width-32 && r.height<innerHeight-180 && el.matches(':focus-visible')) {
      el.scrollIntoView({block:'center',behavior:'instant'});
    }
  }
  document.addEventListener('focusin',()=>requestAnimationFrame(avoidOverlap));
  render();
})();
