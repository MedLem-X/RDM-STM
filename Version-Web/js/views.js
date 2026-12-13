/* RDM STM by M. Lemsyeh — vues (formulaires, résultats, schémas) */
(function () {
  const RDM = window.RDM;
  const D = RDM.data;
  const C = RDM.calc;

  function fmt(v, d) {
    if (!Number.isFinite(v)) return '—';
    if (v !== 0 && Math.abs(v) < 0.01) return v.toExponential(1).replace('.', ',');
    return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d == null ? 2 : d }).format(v);
  }
  function fmtU(v, u, d) { return fmt(v, d) + ' ' + u; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  function idFor(path) { return 'fld-' + path.replace(/[^a-z0-9]+/gi, '-'); }

  function numberField(label, path, value, unit, opts) {
    opts = opts || {};
    const id = idFor(path);
    const step = opts.step == null ? 'any' : opts.step;
    const min = opts.min == null ? '' : ' min="' + opts.min + '"';
    const hint = opts.hint ? '<span class="field-hint">' + opts.hint + '</span>' : '';
    return '<label class="field" for="' + id + '"><span class="field-label">' + label + hint + '</span>' +
      '<span class="input-wrap"><input id="' + id + '" type="number" inputmode="decimal" data-bind="' + path + '" value="' +
      (value == null ? '' : value) + '" step="' + step + '"' + min + '>' +
      (unit ? '<span class="unit">' + unit + '</span>' : '') + '</span></label>';
  }

  function selectField(label, path, options, value) {
    const id = idFor(path);
    const opts = options.map(function (o) {
      return '<option value="' + esc(o.value) + '"' + (String(o.value) === String(value) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
    }).join('');
    return '<label class="field" for="' + id + '"><span class="field-label">' + label + '</span>' +
      '<select id="' + id + '" data-bind="' + path + '">' + opts + '</select></label>';
  }

  function segmented(label, path, options, value) {
    const btns = options.map(function (o) {
      return '<button type="button" class="seg-btn' + (String(o.value) === String(value) ? ' active' : '') +
        '" data-seg="' + path + '" data-value="' + esc(o.value) + '">' + esc(o.label) + '</button>';
    }).join('');
    return '<div class="field"><span class="field-label">' + label + '</span><div class="segmented" data-seg-group="' + path + '">' + btns + '</div></div>';
  }

  function checkboxField(label, path, checked) {
    const id = idFor(path);
    return '<label class="field" for="' + id + '" style="flex-direction:row;align-items:center;gap:10px;cursor:pointer">' +
      '<input id="' + id + '" type="checkbox" data-bind="' + path + '"' + (checked ? ' checked' : '') +
      ' style="width:18px;height:18px;accent-color:var(--primary);flex:none">' +
      '<span class="field-label" style="margin:0">' + label + '</span></label>';
  }

  function head(module) {
    const meta = {
      traction: { kicker: 'Sollicitation simple', title: 'Traction / Compression', desc: 'Effort normal constant, contrainte uniforme et déformation longitudinale. Vérifiez la résistance et calculez l’allongement ou le raccourcissement.' },
      shear: { kicker: 'Sollicitation simple', title: 'Cisaillement', desc: 'Contrainte tangentielle dans une section ou dans un assemblage riveté. Comparez la contrainte calculée à la contrainte admissible.' },
      torsion: { kicker: 'Sollicitation simple', title: 'Torsion simple', desc: 'Arbre circulaire soumis à un couple : contrainte tangentielle maximale, angle unitaire de torsion et rotation totale.' },
      flexion: { kicker: 'Sollicitation simple', title: 'Flexion plane simple', desc: 'Poutre droite chargée dans son plan : réactions, diagrammes T(x) et M(x), contrainte normale maximale et flèche (bonus).' }
    }[module];
    return '<div><span class="module-kicker">' + meta.kicker + '</span><h1>' + meta.title + '</h1><p>' + meta.desc + '</p></div>';
  }

  function dimsFields(module, st) {
    const type = st.section;
    const dims = st.dims || {};
    if (type === 'rect') {
      return '<div class="grid-2">' +
        numberField('Largeur b', module + '.dims.b', dims.b, 'mm', { min: 0.1, step: 1 }) +
        numberField('Hauteur h', module + '.dims.h', dims.h, 'mm', { min: 0.1, step: 1 }) +
        '</div>';
    }
    if (type === 'square') {
      return numberField('Côté a', module + '.dims.a', dims.a, 'mm', { min: 0.1, step: 1 });
    }
    if (type === 'circle') {
      return numberField('Diamètre d', module + '.dims.d', dims.d, 'mm', { min: 0.1, step: 1 });
    }
    if (type === 'tube') {
      return '<div class="grid-2">' +
        numberField('Diamètre ext. D', module + '.dims.D', dims.D, 'mm', { min: 1, step: 1 }) +
        numberField('Diamètre int. d', module + '.dims.d', dims.d, 'mm', { min: 0, step: 1 }) +
        '</div>';
    }
    if (type === 'ipe') {
      const options = D.ipe.map(function (p) { return { value: p.name, label: p.name + '  (' + fmt(p.h, 0) + '×' + fmt(p.b, 0) + ' mm)' }; });
      return selectField('Profilé', module + '.dims.profile', options, dims.profile || 'IPE 200');
    }
    return '';
  }

  function props(module, st) {
    const sec = C.sectionOf(st);
    let out = '';
    out += '<div class="prop"><span>Aire S</span><strong>' + fmt(sec.A, 0) + ' mm²</strong></div>';
    out += '<div class="prop"><span>I<sub>Gz</sub></span><strong>' + fmt(sec.I / 1e4, 1) + ' cm⁴</strong></div>';
    out += '<div class="prop"><span>W<sub>z</sub></span><strong>' + fmt(sec.W / 1e3, 1) + ' cm³</strong></div>';
    if (sec.I0) out += '<div class="prop"><span>I<sub>0</sub> polaire</span><strong>' + fmt(sec.I0 / 1e4, 1) + ' cm⁴</strong></div>';
    else out += '<div class="prop"><span>Profilé</span><strong>' + esc(sec.label) + '</strong></div>';
    return out;
  }

  function libraryCard(module, st, opts) {
    opts = opts || {};
    const mats = D.materialOptions;
    const secs = opts.torsion ? D.torsionSections : D.sectionOptions;
    let html = '<div class="card">' +
      '<div class="card-title"><span class="dot"></span>Matériau & section</div>' +
      selectField('Matériau', module + '.material', mats, st.material);
    if (st.material === 'CUSTOM') {
      html += '<div class="grid-2">' +
        numberField('Module E', module + '.customE', st.customE, 'MPa', { min: 1, step: 1000 }) +
        numberField('Module G', module + '.customG', st.customG, 'MPa', { min: 1, step: 1000 }) +
        '</div>' +
        numberField('Limite élastique Re', module + '.customRe', st.customRe, 'MPa', { min: 1, step: 1 });
    }
    if (!opts.hideSection) {
      html += selectField('Forme de section', module + '.section', secs, st.section);
      html += '<div data-dims="' + module + '">' + dimsFields(module, st) + '</div>';
      html += '<div class="props" data-props="' + module + '">' + props(module, st) + '</div>';
    } else {
      html += '<div class="note" style="margin-top:4px">Le diamètre des rivets et l’épaisseur de la tôle se saisissent dans la carte « Sollicitation ».</div>';
      html += '<div class="props" style="grid-template-columns:1fr">' +
        '<div class="prop"><span>Limite élastique Re</span><strong>' + fmt(C.materialOf(st).Re, 0) + ' MPa</strong></div></div>';
    }
    html += '</div>';
    return html;
  }

  function actionsCard() {
    return '<div class="card">' +
      '<div class="card-actions">' +
      '<button class="btn" data-action="example"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/></svg>Exemple</button>' +
      '<button class="btn" data-action="reset-module"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/></svg>Réinitialiser</button>' +
      '</div></div>';
  }

  function tractionForm(st) {
    return '<div class="card">' +
      '<div class="card-title"><span class="dot"></span>Sollicitation</div>' +
      segmented('Type d’effort', 'traction.type', [{ value: 'traction', label: 'Traction' }, { value: 'compression', label: 'Compression' }], st.type) +
      numberField('Effort normal N', 'traction.N', st.N, 'kN', { min: 0, step: 1 }) +
      numberField('Longueur initiale L', 'traction.L', st.L, 'm', { min: 0, step: 0.1 }) +
      numberField('Coefficient de sécurité s', 'traction.safety', st.safety, '', { min: 0.1, step: 0.1 }) +
      '<div class="note">σ̄ = Re / s. Pour un acier S235 avec s = 1,5, σ̄ ≈ 156,7 MPa.</div>' +
      '</div>' +
      libraryCard('traction', st) +
      actionsCard();
  }

  function shearForm(st) {
    const rivet = st.mode === 'rivet';
    let sol = '<div class="card">' +
      '<div class="card-title"><span class="dot"></span>Sollicitation</div>' +
      segmented('Mode de calcul', 'shear.mode', [{ value: 'section', label: 'Section' }, { value: 'rivet', label: 'Assemblage riveté' }], st.mode);
    if (rivet) {
      sol += numberField('Effort F', 'shear.F', st.F, 'kN', { min: 0, step: 1 }) +
        '<div class="grid-2">' +
        numberField('Nombre de rivets n', 'shear.n', st.n, '', { min: 1, step: 1 }) +
        numberField('Plans de cisaillement m', 'shear.planes', st.planes, '', { min: 1, step: 1 }) +
        numberField('Diamètre rivet d', 'shear.d', st.d, 'mm', { min: 0.1, step: 1 }) +
        numberField('Épaisseur tôle e', 'shear.e', st.e, 'mm', { min: 0.1, step: 1 }) +
        '</div>' +
        '<div class="note">S<sub>rivet</sub> = π·d²/4. Le matage est calculé à titre indicatif.</div>';
    } else {
      sol += numberField('Effort tranchant T', 'shear.T', st.T, 'kN', { min: 0, step: 1 }) +
        segmented('Contrainte utilisée', 'shear.shearHyp', [{ value: 'moyenne', label: 'Moyenne T/S' }, { value: 'max', label: 'Maximale' }], st.shearHyp) +
        '<div class="note">La contrainte maximale dépend de la forme : 1,5·τ<sub>moy</sub> (rectangle), 4/3·τ<sub>moy</sub> (cercle).</div>';
    }
    sol += selectField('Critère de comparaison', 'shear.tauCriterion', [
      { value: 'mises', label: 'von Mises : τ̄ = Re/(s√3)' },
      { value: 'tresca', label: 'Tresca : τ̄ = Re/(2s)' }
    ], st.tauCriterion) +
      numberField('Coefficient de sécurité s', 'shear.safety', st.safety, '', { min: 0.1, step: 0.1 }) +
      '</div>';
    return sol + libraryCard('shear', st, { hideSection: rivet }) + actionsCard();
  }

  function torsionForm(st) {
    const power = st.mode === 'power';
    let load = '<div class="card">' +
      '<div class="card-title"><span class="dot"></span>Chargement</div>' +
      segmented('Mode d’entrée', 'torsion.mode', [{ value: 'couple', label: 'Couple Mt' }, { value: 'power', label: 'Puissance P' }], st.mode);
    if (power) {
      load += '<div class="grid-2">' +
        numberField('Puissance P', 'torsion.P', st.P, 'kW', { min: 0, step: 0.1 }) +
        numberField('Vitesse N', 'torsion.rpm', st.rpm, 'tr/min', { min: 0.1, step: 10 }) +
        '</div>' +
        '<div class="note">Mt = P / ω avec ω = 2πN/60.</div>';
    } else {
      load += numberField('Couple de torsion Mt', 'torsion.Mt', st.Mt, 'N·m', { min: 0, step: 1 });
    }
    load += numberField('Longueur de l’arbre L', 'torsion.L', st.L, 'm', { min: 0, step: 0.1 }) +
      selectField('Critère de comparaison', 'torsion.tauCriterion', [
        { value: 'mises', label: 'von Mises : τ̄ = Re/(s√3)' },
        { value: 'tresca', label: 'Tresca : τ̄ = Re/(2s)' }
      ], st.tauCriterion) +
      numberField('Coefficient de sécurité s', 'torsion.safety', st.safety, '', { min: 0.1, step: 0.1 }) +
      '</div>';
    return load + libraryCard('torsion', st, { torsion: true }) + actionsCard();
  }

  function loadList(st) {
    const loads = Array.isArray(st.loads) ? st.loads : [];
    let html = '<div class="load-list">';
    if (!loads.length) {
      html += '<div class="empty-loads">Aucune charge. Ajoutez une charge concentrée ou répartie.</div>';
    }
    loads.forEach(function (l, i) {
      const isUdl = l.type === 'udl';
      html += '<div class="load-item">' +
        '<div class="load-head"><strong><span class="load-dot"></span>Charge ' + (i + 1) + '</strong>' +
        '<button class="btn btn-danger btn-sm" data-action="remove-load" data-index="' + i + '" aria-label="Supprimer la charge ' + (i + 1) + '">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg></button></div>' +
        selectField('Type', 'flexion.loads.' + i + '.type', [
          { value: 'point', label: 'Charge concentrée' },
          { value: 'udl', label: 'Charge répartie' }
        ], l.type) +
        '<div class="load-grid">';
      if (isUdl) {
        html += numberField('Intensité q', 'flexion.loads.' + i + '.q', l.q, 'kN/m', { min: 0, step: 0.1 }) +
          numberField('Début a', 'flexion.loads.' + i + '.a', l.a, 'm', { min: 0, step: 0.1 }) +
          numberField('Fin b', 'flexion.loads.' + i + '.b', l.b, 'm', { min: 0, step: 0.1 });
      } else {
        html += numberField('Effort P', 'flexion.loads.' + i + '.P', l.P, 'kN', { min: 0, step: 0.1 }) +
          numberField('Position a', 'flexion.loads.' + i + '.a', l.a, 'm', { min: 0, step: 0.1 });
      }
      html += '<div class="full">' + selectField('Sens', 'flexion.loads.' + i + '.dir', [
        { value: 'down', label: '↓ Vers le bas' },
        { value: 'up', label: '↑ Vers le haut' }
      ], l.dir) + '</div></div></div>';
    });
    html += '</div><button class="btn add-load" data-action="add-load">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>Ajouter une charge</button>';
    return html;
  }

  function flexionForm(st) {
    const support = st.support === 'cantilever';
    return '<div class="card">' +
      '<div class="card-title"><span class="dot"></span>Poutre</div>' +
      segmented('Type de poutre', 'flexion.support', [
        { value: 'simple', label: '2 appuis simples' },
        { value: 'cantilever', label: 'Encastrée' }
      ], st.support) +
      numberField('Longueur L', 'flexion.L', st.L, 'm', { min: 0.01, step: 0.1 }) +
      numberField('Coefficient de sécurité s', 'flexion.safety', st.safety, '', { min: 0.1, step: 0.1 }) +
      '</div>' +
      '<div class="card">' +
      '<div class="card-title"><span class="dot"></span>Charges</div>' +
      '<div id="flexion-loads">' + loadList(st) + '</div>' +
      '</div>' +
      libraryCard('flexion', st) +
      '<div class="card">' + checkboxField('Afficher la flèche (bonus)', 'flexion.showDeflection', st.showDeflection) + '</div>' +
      actionsCard();
  }

  function form(module, st) {
    if (module === 'traction') return tractionForm(st);
    if (module === 'shear') return shearForm(st);
    if (module === 'torsion') return torsionForm(st);
    return flexionForm(st);
  }

  RDM.views = {
    fmt: fmt,
    fmtU: fmtU,
    esc: esc,
    head: head,
    form: form,
    props: props,
    dimsFields: dimsFields,
    loadList: loadList,
    libraryCard: libraryCard,
    actionsCard: actionsCard
  };
})();
