/* RDM STM by M. Lemsyeh — application : état, interactions, persistance */
(function () {
  const RDM = window.RDM;
  const V = RDM.views;
  const STORAGE_KEY = 'rdm-stm-project-v1';

  const DEFAULTS = {
    theme: 'dark',
    tab: 'traction',
    traction: {
      type: 'traction', N: 50, L: 1, safety: 1.5,
      material: 'S235', customE: 210000, customG: 81000, customRe: 235,
      section: 'rect', dims: { b: 20, h: 20 }
    },
    shear: {
      mode: 'section', T: 20, shearHyp: 'moyenne',
      F: 30, n: 4, planes: 1, d: 12, e: 8,
      tauCriterion: 'mises', safety: 1.5,
      material: 'S235', customE: 210000, customG: 81000, customRe: 235,
      section: 'circle', dims: { d: 20 }
    },
    torsion: {
      mode: 'couple', Mt: 200, P: 30, rpm: 1500, L: 1,
      tauCriterion: 'mises', safety: 1.5,
      material: 'S235', customE: 210000, customG: 81000, customRe: 235,
      section: 'circle', dims: { d: 30 }
    },
    flexion: {
      support: 'simple', L: 4, safety: 1.5,
      material: 'S235', customE: 210000, customG: 81000, customRe: 235,
      section: 'rect', dims: { b: 60, h: 100 },
      showDeflection: true,
      loads: [{ type: 'point', P: 10, a: 2, dir: 'down' }]
    }
  };

  const EXAMPLES = {
    traction: {
      type: 'compression', N: 80, L: 1.2, safety: 1.5,
      material: 'S235', section: 'rect', dims: { b: 30, h: 40 }
    },
    shear: {
      mode: 'rivet', F: 30, n: 4, planes: 1, d: 12, e: 8,
      tauCriterion: 'mises', safety: 1.5, material: 'S235'
    },
    torsion: {
      mode: 'power', P: 30, rpm: 1500, L: 1.2, d: 35,
      tauCriterion: 'mises', safety: 1.5, material: 'S235',
      section: 'circle', dims: { d: 35 }
    },
    flexion: {
      support: 'simple', L: 5, safety: 1.5,
      material: 'S235', section: 'rect', dims: { b: 80, h: 120 },
      showDeflection: true,
      loads: [
        { type: 'point', P: 8, a: 2, dir: 'down' },
        { type: 'udl', q: 3, a: 0, b: 5, dir: 'down' }
      ]
    }
  };

  const MODULES = ['traction', 'shear', 'torsion', 'flexion'];
  const TABS = MODULES.concat(['infos']);
  const computed = {};
  let state = null;
  let saveTimer = null;
  let toastTimer = null;
  const updateTimers = {};

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function isObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

  function deepMerge(base, extra) {
    if (extra === undefined) return clone(base);
    if (Array.isArray(extra)) return clone(extra);
    if (isObject(extra)) {
      const out = isObject(base) ? clone(base) : {};
      Object.keys(extra).forEach(function (k) {
        out[k] = deepMerge(base && base[k], extra[k]);
      });
      return out;
    }
    return extra;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return deepMerge(clone(DEFAULTS), JSON.parse(raw));
    } catch (e) { /* stockage indisponible */ }
    return clone(DEFAULTS);
  }

  function saveNow() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 450);
  }

  function setByPath(obj, path, value) {
    const parts = path.split('.');
    let target = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const k = parts[i];
      if (target[k] == null) target[k] = {};
      target = target[k];
    }
    target[parts[parts.length - 1]] = value;
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  /* ---------------- Thème ---------------- */
  const ICON_SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  const ICON_MOON = '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>';

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme === 'light' ? 'light' : 'dark');
    const icon = document.getElementById('theme-icon');
    if (icon) icon.innerHTML = state.theme === 'light' ? ICON_MOON : ICON_SUN;
  }

  /* ---------------- Rendu ---------------- */
  function renderForm(module) {
    const el = document.getElementById(module + '-inputs');
    if (el) el.innerHTML = V.form(module, state[module]);
  }

  function renderHead(module) {
    const el = document.getElementById(module + '-head');
    if (el) el.innerHTML = V.head(module);
  }

  function renderLoadList() {
    const el = document.getElementById('flexion-loads');
    if (el) el.innerHTML = V.loadList(state.flexion);
  }

  function updateModule(module) {
    const st = state[module];
    let res;
    try {
      res = RDM.calc[module](st);
      computed[module] = res;
      const vizEl = document.getElementById(module + '-viz');
      const resEl = document.getElementById(module + '-results');
      if (vizEl) vizEl.innerHTML = RDM.views.viz(module, st, res);
      if (resEl) resEl.innerHTML = RDM.views.results(module, st, res);
      const propsEl = document.querySelector('[data-props="' + module + '"]');
      if (propsEl) propsEl.innerHTML = V.props(module, st);
    } catch (e) {
      console.error(e);
      const resEl = document.getElementById(module + '-results');
      if (resEl) resEl.innerHTML = '<div class="card"><div class="card-title"><span class="dot"></span>Résultats</div><div class="note danger">Erreur de calcul : ' + V.esc(e.message) + '</div></div>';
    }
    scheduleSave();
  }

  function scheduleUpdate(module) {
    clearTimeout(updateTimers[module]);
    updateTimers[module] = setTimeout(function () { updateModule(module); }, 80);
  }

  function renderAll() {
    MODULES.forEach(function (m) {
      renderHead(m);
      renderForm(m);
      updateModule(m);
    });
  }

  function setTab(tab, save) {
    if (TABS.indexOf(tab) === -1) tab = 'traction';
    state.tab = tab;
    document.querySelectorAll('.tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    document.querySelectorAll('.panel').forEach(function (p) {
      p.classList.toggle('active', p.dataset.panel === tab);
    });
    if (MODULES.indexOf(tab) !== -1) updateModule(tab);
    if (save !== false) scheduleSave();
  }

  /* ---------------- Rafraîchissements ciblés ---------------- */
  function refreshAfterChange(module, path) {
    const st = state[module];

    if (path === module + '.section') {
      st.dims = clone(RDM.data.sectionDefaults[st.section] || {});
      const dims = document.querySelector('[data-dims="' + module + '"]');
      if (dims) dims.innerHTML = V.dimsFields(module, st);
    }

    if (path === module + '.material') {
      renderForm(module);
    }

    if (path.indexOf('.loads.') !== -1 && path.endsWith('.type')) {
      renderLoadList();
    }
  }

  /* ---------------- Événements ---------------- */
  function readValue(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'number') {
      const n = parseFloat(String(el.value).replace(',', '.'));
      return Number.isFinite(n) ? n : 0;
    }
    return el.value;
  }

  function onBoundInput(e) {
    const el = e.target;
    if (!el.dataset || !el.dataset.bind) return;
    if (el.tagName === 'SELECT' || el.type === 'checkbox') return;
    const path = el.dataset.bind;
    setByPath(state, path, readValue(el));
    const module = path.split('.')[0];
    refreshAfterChange(module, path);
    scheduleUpdate(module);
  }

  function onBoundChange(e) {
    const el = e.target;
    if (!el.dataset || !el.dataset.bind) return;
    if (el.tagName !== 'SELECT' && el.type !== 'checkbox') return;
    const path = el.dataset.bind;
    setByPath(state, path, readValue(el));
    const module = path.split('.')[0];
    refreshAfterChange(module, path);
    scheduleUpdate(module);
  }

  function setSegmented(path, value) {
    setByPath(state, path, value);
    const module = path.split('.')[0];
    renderForm(module);
    updateModule(module);
  }

  function closeMenu() {
    const m = document.getElementById('project-menu');
    const b = document.getElementById('btn-project');
    if (m) m.classList.remove('open');
    if (b) b.setAttribute('aria-expanded', 'false');
  }

  function openHelp() { document.getElementById('help-modal').classList.add('open'); }
  function closeHelp() { document.getElementById('help-modal').classList.remove('open'); }

  function handleAction(action, btn) {
    const panel = btn.closest('.panel');
    let module = panel ? panel.dataset.panel : state.tab;
    if (MODULES.indexOf(module) === -1) module = 'traction';

    if (action === 'example') {
      state[module] = deepMerge(clone(DEFAULTS[module]), clone(EXAMPLES[module] || {}));
      renderForm(module);
      updateModule(module);
      showToast('Exemple chargé');
    } else if (action === 'reset-module') {
      state[module] = clone(DEFAULTS[module]);
      renderForm(module);
      updateModule(module);
      showToast('Module réinitialisé');
    } else if (action === 'add-load') {
      state.flexion.loads = state.flexion.loads || [];
      const a = Math.max(0, Math.min(state.flexion.L || 1, (state.flexion.L || 1) / 2));
      state.flexion.loads.push({ type: 'point', P: 5, a: a, dir: 'down' });
      renderLoadList();
      updateModule('flexion');
    } else if (action === 'remove-load') {
      const i = parseInt(btn.dataset.index, 10);
      if (state.flexion.loads && i >= 0 && i < state.flexion.loads.length) {
        state.flexion.loads.splice(i, 1);
        renderLoadList();
        updateModule('flexion');
      }
    } else if (action === 'save') {
      saveNow();
      showToast('Projet enregistré dans le navigateur');
    } else if (action === 'load') {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) { showToast('Aucun projet enregistré'); return; }
        state = deepMerge(clone(DEFAULTS), JSON.parse(raw));
        applyTheme();
        renderAll();
        setTab(state.tab || 'traction');
        showToast('Projet chargé');
      } catch (e) { showToast('Impossible de charger le projet'); }
    } else if (action === 'export') {
      try {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'projet-rdm-stm.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1200);
        showToast('Projet exporté en JSON');
      } catch (e) { showToast('Export impossible'); }
    } else if (action === 'import') {
      const input = document.getElementById('import-file');
      if (input) input.click();
    } else if (action === 'reset-all') {
      if (confirm('Réinitialiser tous les modules et revenir aux valeurs par défaut ?')) {
        state = clone(DEFAULTS);
        applyTheme();
        renderAll();
        setTab('traction');
        saveNow();
        showToast('Projet réinitialisé');
      }
    }
    closeMenu();
  }

  function bindEvents() {
    document.addEventListener('input', onBoundInput);
    document.addEventListener('change', onBoundChange);

    document.addEventListener('click', function (e) {
      const seg = e.target.closest('[data-seg]');
      if (seg) {
        setSegmented(seg.dataset.seg, seg.dataset.value);
        return;
      }
      const tab = e.target.closest('.tab');
      if (tab) {
        setTab(tab.dataset.tab);
        return;
      }
      const action = e.target.closest('[data-action]');
      if (action) {
        handleAction(action.dataset.action, action);
        return;
      }
      if (!e.target.closest('.menu-wrap')) closeMenu();
    });

    const btnProject = document.getElementById('btn-project');
    if (btnProject) {
      btnProject.addEventListener('click', function (e) {
        e.stopPropagation();
        const m = document.getElementById('project-menu');
        const open = m.classList.toggle('open');
        btnProject.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    const btnTheme = document.getElementById('btn-theme');
    if (btnTheme) {
      btnTheme.addEventListener('click', function () {
        state.theme = state.theme === 'light' ? 'dark' : 'light';
        applyTheme();
        scheduleSave();
      });
    }

    const btnHelp = document.getElementById('btn-help');
    if (btnHelp) btnHelp.addEventListener('click', openHelp);
    const btnCloseHelp = document.getElementById('btn-close-help');
    if (btnCloseHelp) btnCloseHelp.addEventListener('click', closeHelp);

    const modal = document.getElementById('help-modal');
    if (modal) {
      modal.addEventListener('click', function (e) { if (e.target === modal) closeHelp(); });
    }

    /* Clic droit désactivé dans toute l'application. */
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeHelp(); closeMenu(); }
    });

    const btnPrint = document.getElementById('btn-print');
    if (btnPrint) btnPrint.addEventListener('click', function () { window.print(); });

    const btnQuit = document.getElementById('btn-quit');
    if (btnQuit) {
      btnQuit.addEventListener('click', function () {
        saveNow();
        if (window.chrome && window.chrome.webview && window.chrome.webview.postMessage) {
          window.chrome.webview.postMessage('quit');
        } else {
          window.close();
          setTimeout(function () {
            showToast('Fermez l’onglet (Ctrl+W) pour quitter.');
          }, 250);
        }
      });
    }

    const importFile = document.getElementById('import-file');
    if (importFile) {
      importFile.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function () {
          try {
            const parsed = JSON.parse(String(reader.result));
            state = deepMerge(clone(DEFAULTS), parsed);
            applyTheme();
            renderAll();
            setTab(state.tab || 'traction');
            saveNow();
            showToast('Projet importé');
          } catch (err) {
            showToast('Fichier JSON invalide');
          }
        };
        reader.readAsText(file);
        e.target.value = '';
      });
    }

    window.addEventListener('beforeunload', saveNow);
  }

  function init() {
    state = loadState();
    applyTheme();
    bindEvents();
    renderAll();
    setTab(state.tab || 'traction', false);
    saveNow();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
