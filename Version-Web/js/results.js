/* RDM STM by M. Lemsyeh — résultats & visualisations */
(function () {
  const RDM = window.RDM;
  const V = RDM.views;
  const C = RDM.calc;
  const D = RDM.data;
  const fmt = V.fmt;
  const esc = V.esc;

  function fmtU(v, u, d) { return fmt(v, d) + ' ' + u; }

  function badge(ok, okText, koText) {
    return '<span class="badge ' + (ok ? 'ok' : 'ko') + '">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
      (ok ? '<path d="M20 6L9 17l-5-5"/>' : '<path d="M18 6L6 18M6 6l12 12"/>') +
      '</svg>' + (ok ? (okText || 'Vérifié') : (koText || 'Non vérifié')) + '</span>';
  }

  function gauge(ratio, left, right) {
    const r = Number.isFinite(ratio) ? ratio : 0;
    const w = Math.min(100, Math.max(0, r * 100));
    const cls = r <= 0.8 ? 'ok' : (r <= 1 ? 'warn' : 'ko');
    return '<div class="gauge">' +
      '<div class="gauge-head"><span>Taux de travail</span><span>' + fmt(r * 100, 1) + ' %</span></div>' +
      '<div class="gauge-track"><div class="gauge-fill ' + cls + '" style="width:' + w + '%"></div></div>' +
      '<div class="gauge-foot"><span>0</span><span>' + (right || '') + '</span></div>' +
      '</div>';
  }

  function kv(rows) {
    return '<div class="kv">' + rows.map(function (r) {
      return '<div class="kv-row"><span class="k">' + r[0] + '</span><span class="v' + (r[3] ? ' ' + r[3] : '') + '">' + r[1] + (r[2] ? ' <small>' + r[2] + '</small>' : '') + '</span></div>';
    }).join('') + '</div>';
  }

  function step(n, formula, sub) {
    return '<div class="step"><span class="step-n">' + n + '</span><div class="step-body">' +
      '<div class="formula">' + formula + '</div><div class="step-sub">' + sub + '</div></div></div>';
  }

  function resultCard(label, value, unit, sub, ok, ratio, gaugeRight) {
    return '<div class="card result-card"><div class="result-top">' +
      '<div class="result-label">' + label + '</div>' +
      '<div class="result-value"><strong>' + value + '</strong><span>' + unit + '</span></div>' +
      '<div class="result-sub">' + sub + '</div>' +
      '<div class="mt-12">' + badge(ok) + '</div>' +
      gauge(ratio, '', gaugeRight) +
      '</div></div>';
  }

  function barCompare(items) {
    const max = Math.max.apply(null, items.map(function (i) { return Math.abs(i.value); }).concat([1e-9]));
    return '<div class="bar-compare">' + items.map(function (i) {
      const w = Math.min(100, Math.abs(i.value) / max * 100);
      return '<div class="bar-row"><span class="bar-label">' + i.label + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + w + '%;background:' + i.color + '"></div></div>' +
        '<strong class="bar-val">' + fmt(i.value, 1) + ' MPa</strong></div>';
    }).join('') + '</div>';
  }

  /* ==================== TRACTION / COMPRESSION ==================== */
  function tractionResults(st, res) {
    const comp = res.type === 'compression';
    const main = '<div class="card result-card"><div class="result-top">' +
      '<div class="result-label">Contrainte normale ' + (comp ? '(compression)' : '(traction)') + '</div>' +
      '<div class="result-value"><strong>' + fmt(res.sigmaAbs, 2) + '</strong><span>MPa</span></div>' +
      '<div class="result-sub">σ̄ = Re / s = ' + fmt(res.sigmaAdm, 2) + ' MPa · marge ' + fmt(res.margin, 1) + ' %</div>' +
      '<div class="mt-12">' + badge(res.okStress) + '</div>' +
      gauge(res.ratio, '', 'σ̄ = ' + fmt(res.sigmaAdm, 1) + ' MPa') +
      '</div>' +
      '<div style="padding:12px 18px 16px">' +
      kv([
        ['Effort normal N', fmt(res.N / 1000, 2) + ' kN', comp ? 'compression' : 'traction'],
        ['Aire de la section S', fmt(res.sec.A, 0) + ' mm²', res.sec.label],
        ['Déformation ε', fmt(res.eps * 100, 4) + ' %', ''],
        [comp ? 'Raccourcissement ΔL' : 'Allongement ΔL', fmt(res.dL, 3) + ' mm', '', Math.abs(res.dL) > 0 ? (res.dL < 0 ? 'ko' : 'ok') : ''],
        ['Énergie de déformation', fmt(res.energy, 3) + ' J', ''],
        ['Limite élastique Re', fmt(res.mat.Re, 0) + ' MPa', res.mat.label]
      ]) + '</div></div>';

    const steps = '<div class="card"><div class="card-title"><span class="dot"></span>Démarche détaillée</div><div class="steps">' +
      step(1, 'σ = N / S', 'σ = ' + fmt(res.N, 0) + ' N / ' + fmt(res.sec.A, 0) + ' mm² = <b>' + fmt(res.sigma, 2) + ' MPa</b>') +
      step(2, 'ε = σ / E = ΔL / L', 'ε = ' + fmt(res.sigma, 2) + ' / ' + fmt(res.mat.E, 0) + ' = <b>' + fmt(res.eps * 100, 4) + ' %</b>') +
      step(3, 'ΔL = N·L / (E·S)', 'ΔL = (' + fmt(res.N, 0) + ' × ' + fmt(res.L * 1000, 0) + ') / (' + fmt(res.mat.E, 0) + ' × ' + fmt(res.sec.A, 0) + ') = <b>' + fmt(res.dL, 3) + ' mm</b>') +
      step(4, 'σ ≤ σ̄ = Re / s', 'σ̄ = ' + fmt(res.mat.Re, 0) + ' / ' + fmt(res.s, 2) + ' = <b>' + fmt(res.sigmaAdm, 2) + ' MPa</b> → ' + (res.okStress ? 'condition vérifiée' : 'condition non vérifiée')) +
      '</div>' +
      '<div class="note' + (res.okStress ? '' : ' danger') + '">' + (res.okStress ? 'La section résiste à l’effort appliqué avec le coefficient de sécurité choisi.' : 'La contrainte dépasse la contrainte admissible : augmentez la section ou réduisez l’effort.') + '</div></div>';

    return main + steps;
  }

  function tractionViz(st, res) {
    return '<div class="card viz-card"><div class="viz-head"><h3><span class="dot"></span>Schéma de principe</h3><span class="viz-tag">' + fmt(res.L, 2) + ' m</span></div>' +
      '<div class="viz-body">' + RDM.draw.tractionSchema(st, res) + '</div></div>' +
      '<div class="card viz-card"><div class="viz-head"><h3><span class="dot"></span>Diagramme des contraintes</h3><span class="viz-tag">σ = constante</span></div>' +
      '<div class="viz-body">' + RDM.draw.lineChart({
        points: [[0, res.sigmaAbs], [res.L, res.sigmaAbs]],
        color: res.type === 'compression' ? 'var(--danger)' : 'var(--primary)',
        yUnit: 'MPa', xUnit: 'm', xLabel: 'x', yLabel: 'σ', height: 220, markLabel: 'σ ='
      }) + '</div></div>';
  }

  /* ==================== CISAILLEMENT ==================== */
  function shearResults(st, res) {
    const main = '<div class="card result-card"><div class="result-top">' +
      '<div class="result-label">Contrainte tangentielle ' + (res.mode === 'rivet' ? 'dans le rivet' : 'de cisaillement') + '</div>' +
      '<div class="result-value"><strong>' + fmt(res.tau, 2) + '</strong><span>MPa</span></div>' +
      '<div class="result-sub">τ̄ = ' + fmt(res.tauAdm, 2) + ' MPa · marge ' + fmt(res.margin, 1) + ' %</div>' +
      '<div class="mt-12">' + badge(res.okStress) + '</div>' +
      gauge(res.ratio, '', 'τ̄ = ' + fmt(res.tauAdm, 1) + ' MPa') +
      '</div>' +
      '<div style="padding:12px 18px 16px">' +
      kv(res.mode === 'rivet' ? [
        ['Effort F', fmt(res.F / 1000, 2) + ' kN', ''],
        ['Section d’un rivet', fmt(res.area, 1) + ' mm²', 'π·d²/4'],
        ['Nombre de rivets n', String(res.n), ''],
        ['Plans de cisaillement m', String(res.planes), ''],
        ['Effort par rivet', fmt(res.forcePerRivet / 1000, 2) + ' kN', ''],
        ['Pression de matage σbr', fmt(res.bearing, 1) + ' MPa', 'indicatif']
      ] : [
        ['Effort tranchant T', fmt(res.F / 1000, 2) + ' kN', ''],
        ['Aire cisaillée S', fmt(res.area, 1) + ' mm²', res.sec.label],
        ['τ moyenne', fmt(res.tauAvg, 2) + ' MPa', 'T/S'],
        ['τ maximale', fmt(res.tauMax, 2) + ' MPa', 'indicatif'],
        ['Coefficient de forme', fmt(res.tauMax / (res.tauAvg || 1), 2), '']
      ]).concat([
        ['Contrainte admissible τ̄', fmt(res.tauAdm, 2) + ' MPa', (st.tauCriterion === 'tresca' ? 'Tresca' : 'von Mises')]
      ]) + '</div></div>';

    const steps = '<div class="card"><div class="card-title"><span class="dot"></span>Démarche détaillée</div><div class="steps">' +
      (res.mode === 'rivet' ?
        step(1, 'S = π·d² / 4', 'S = π × ' + fmt(res.d, 1) + '² / 4 = <b>' + fmt(res.area, 1) + ' mm²</b>') +
        step(2, 'τ = F / (n·m·S)', 'τ = ' + fmt(res.F, 0) + ' / (' + res.n + ' × ' + res.planes + ' × ' + fmt(res.area, 1) + ') = <b>' + fmt(res.tau, 2) + ' MPa</b>') +
        step(3, 'σbr = F / (n·d·e)', 'σbr = ' + fmt(res.F, 0) + ' / (' + res.n + ' × ' + fmt(res.d, 1) + ' × ' + fmt(res.e, 1) + ') = <b>' + fmt(res.bearing, 1) + ' MPa</b>') +
        step(4, 'τ ≤ τ̄', 'τ̄ = ' + fmt(res.tauAdm, 2) + ' MPa → ' + (res.okStress ? 'condition vérifiée' : 'condition non vérifiée')) :
        step(1, 'τmoy = T / S', 'τmoy = ' + fmt(res.F, 0) + ' / ' + fmt(res.area, 1) + ' = <b>' + fmt(res.tauAvg, 2) + ' MPa</b>') +
        step(2, 'τmax = k · τmoy', 'τmax = ' + fmt(res.tauMax / (res.tauAvg || 1), 2) + ' × ' + fmt(res.tauAvg, 2) + ' = <b>' + fmt(res.tauMax, 2) + ' MPa</b>') +
        step(3, 'τ ≤ τ̄', 'τ̄ = ' + fmt(res.tauAdm, 2) + ' MPa → ' + (res.okStress ? 'condition vérifiée' : 'condition non vérifiée'))) +
      '</div><div class="note' + (res.okStress ? '' : ' danger') + '">' +
      (res.okStress ? 'La contrainte tangentielle reste inférieure à la contrainte admissible.' : 'La contrainte tangentielle dépasse la contrainte admissible : augmentez la section ou le nombre de rivets.') +
      '</div></div>';

    return main + steps;
  }

  function shearViz(st, res) {
    return '<div class="card viz-card"><div class="viz-head"><h3><span class="dot"></span>' + (res.mode === 'rivet' ? 'Assemblage riveté' : 'Élément cisaillé') + '</h3><span class="viz-tag">' + fmt(res.tau, 1) + ' MPa</span></div>' +
      '<div class="viz-body">' + RDM.draw.shearSchema(st, res) + '</div></div>' +
      '<div class="card"><div class="card-title"><span class="dot"></span>Comparaison des contraintes</div>' +
      barCompare([
        { label: 'τ calculée', value: res.tau, color: res.okStress ? 'var(--success)' : 'var(--danger)' },
        { label: res.mode === 'rivet' ? 'τ moyenne' : 'τ moyenne', value: res.tauAvg, color: 'var(--primary)' },
        { label: 'τ admissible', value: res.tauAdm, color: 'var(--accent)' }
      ]) +
      '<div class="note">Critère : ' + (st.tauCriterion === 'tresca' ? 'Tresca (τ̄ = Re/2s)' : 'von Mises (τ̄ = Re/(s√3))') + '. La contrainte maximale de forme est donnée à titre indicatif.</div></div>';
  }

  /* ==================== TORSION ==================== */
  function torsionResults(st, res) {
    const main = '<div class="card result-card"><div class="result-top">' +
      '<div class="result-label">Contrainte tangentielle maximale</div>' +
      '<div class="result-value"><strong>' + fmt(res.tau, 2) + '</strong><span>MPa</span></div>' +
      '<div class="result-sub">τ̄ = ' + fmt(res.tauAdm, 2) + ' MPa · marge ' + fmt(res.margin, 1) + ' %</div>' +
      '<div class="mt-12">' + badge(res.okStress) + '</div>' +
      gauge(res.ratio, '', 'τ̄ = ' + fmt(res.tauAdm, 1) + ' MPa') +
      '</div>' +
      '<div style="padding:12px 18px 16px">' +
      kv([
        ['Couple Mt', fmt(res.Mt, 2) + ' N·m', res.mode === 'power' ? 'calculé' : ''],
        ['Moment polaire I0', fmt(res.sec.I0 / 1e4, 1) + ' cm⁴', ''],
        ['Rayon R', fmt(res.sec.R, 1) + ' mm', ''],
        ['Angle unitaire θ', fmt(res.thetaDegPerM, 3) + ' °/m', fmt(res.thetaPerM, 5) + ' rad/m'],
        ['Rotation totale φ', fmt(res.phiDeg, 3) + ' °', fmt(res.phi, 5) + ' rad'],
        ['Couple admissible Mt̄', fmt(res.MtAdm, 1) + ' N·m', ''],
        ['Puissance admissible', res.Padm == null ? '—' : fmt(res.Padm, 2) + ' kW', '']
      ]) + '</div></div>';

    const steps = '<div class="card"><div class="card-title"><span class="dot"></span>Démarche détaillée</div><div class="steps">' +
      (res.mode === 'power' ? step(1, 'Mt = P / ω', 'ω = 2πN/60 = ' + fmt(res.omega, 2) + ' rad/s → Mt = ' + fmt(res.P * 1000, 0) + ' / ' + fmt(res.omega, 2) + ' = <b>' + fmt(res.Mt, 2) + ' N·m</b>') : '') +
      step(res.mode === 'power' ? 2 : 1, 'τmax = Mt·R / I0', 'τmax = (' + fmt(res.Mt * 1000, 0) + ' × ' + fmt(res.sec.R, 1) + ') / ' + fmt(res.sec.I0, 0) + ' = <b>' + fmt(res.tau, 2) + ' MPa</b>') +
      step(res.mode === 'power' ? 3 : 2, 'θ = Mt / (G·I0)', 'θ = ' + fmt(res.Mt * 1000, 0) + ' / (' + fmt(res.mat.G, 0) + ' × ' + fmt(res.sec.I0, 0) + ') = <b>' + fmt(res.thetaPerM, 5) + ' rad/m</b>') +
      step(res.mode === 'power' ? 4 : 3, 'φ = θ · L', 'φ = ' + fmt(res.thetaPerM, 5) + ' × ' + fmt(res.L, 2) + ' = <b>' + fmt(res.phiDeg, 3) + ' °</b>') +
      step(res.mode === 'power' ? 5 : 4, 'τmax ≤ τ̄', 'τ̄ = ' + fmt(res.tauAdm, 2) + ' MPa → ' + (res.okStress ? 'condition vérifiée' : 'condition non vérifiée')) +
      '</div><div class="note' + (res.okStress ? '' : ' danger') + '">' +
      (res.okStress ? 'L’arbre résiste au couple appliqué. Vérifiez aussi la rigidité si la rotation est limitée.' : 'La contrainte dépasse la contrainte admissible : augmentez le diamètre de l’arbre.') +
      '</div></div>';

    return main + steps;
  }

  function torsionViz(st, res) {
    return '<div class="card viz-card"><div class="viz-head"><h3><span class="dot"></span>Schéma de l’arbre</h3><span class="viz-tag">Mt = ' + fmt(res.Mt, 1) + ' N·m</span></div>' +
      '<div class="viz-body">' + RDM.draw.torsionSchema(st, res) + '</div></div>' +
      '<div class="card viz-card"><div class="viz-head"><h3><span class="dot"></span>Répartition des contraintes</h3><span class="viz-tag">τ(ρ) = Mt·ρ/I0</span></div>' +
      '<div class="viz-body">' + RDM.draw.torsionSection(res) + '</div></div>';
  }

  /* ==================== FLEXION ==================== */
  function flexionResults(st, res) {
    const cant = res.support === 'cantilever';
    const main = '<div class="card result-card"><div class="result-top">' +
      '<div class="result-label">Contrainte normale maximale</div>' +
      '<div class="result-value"><strong>' + fmt(res.sigmaMax, 2) + '</strong><span>MPa</span></div>' +
      '<div class="result-sub">σ̄ = Re / s = ' + fmt(res.sigmaAdm, 2) + ' MPa · marge ' + fmt(res.margin, 1) + ' %</div>' +
      '<div class="mt-12">' + badge(res.okStress) + '</div>' +
      gauge(res.ratio, '', 'σ̄ = ' + fmt(res.sigmaAdm, 1) + ' MPa') +
      '</div>' +
      '<div style="padding:12px 18px 16px">' +
      kv((cant ? [
        ['Réaction verticale R', fmt(res.R, 2) + ' kN', ''],
        ['Moment d’encastrement', fmt(res.Menc, 2) + ' kN·m', '']
      ] : [
        ['Réaction A', fmt(res.A, 2) + ' kN', ''],
        ['Réaction B', fmt(res.B, 2) + ' kN', '']
      ]).concat([
        ['Effort tranchant max |T|', fmt(res.TmaxAbs, 2) + ' kN', 'à x = ' + fmt(res.xTmax, 2) + ' m'],
        ['Moment fléchissant max |M|', fmt(res.MmaxAbs, 2) + ' kN·m', 'à x = ' + fmt(res.xMmax, 2) + ' m'],
        ['Module de flexion W', fmt(res.sec.W / 1e3, 1) + ' cm³', res.sec.label],
        ['Cisaillement τmax', fmt(res.tauMax, 2) + ' MPa', 'indicatif'],
        ['Flèche max', res.ys ? fmt(res.fMax, 2) + ' mm' : '—', res.ys ? 'à x = ' + fmt(res.xfMax, 2) + ' m' : 'désactivée']
      ])) + '</div></div>';

    const steps = '<div class="card"><div class="card-title"><span class="dot"></span>Démarche détaillée</div><div class="steps">' +
      step(1, cant ? 'R = ΣF · M_enc = ΣM' : 'ΣM_A = 0 → B ; ΣF = 0 → A',
        cant ? 'R = <b>' + fmt(res.R, 2) + ' kN</b> · M_enc = <b>' + fmt(res.Menc, 2) + ' kN·m</b>' :
          'B = <b>' + fmt(res.B, 2) + ' kN</b> · A = <b>' + fmt(res.A, 2) + ' kN</b>') +
      step(2, 'T(x) et M(x) par sections', '|T|max = <b>' + fmt(res.TmaxAbs, 2) + ' kN</b> · |M|max = <b>' + fmt(res.MmaxAbs, 2) + ' kN·m</b> à x = ' + fmt(res.xMmax, 2) + ' m') +
      step(3, 'σmax = |M|max / W', 'σmax = (' + fmt(res.MmaxAbs, 2) + ' × 10⁶) / ' + fmt(res.sec.W, 0) + ' = <b>' + fmt(res.sigmaMax, 2) + ' MPa</b>') +
      step(4, 'σmax ≤ σ̄ = Re / s', 'σ̄ = ' + fmt(res.mat.Re, 0) + ' / ' + fmt(res.s, 2) + ' = <b>' + fmt(res.sigmaAdm, 2) + ' MPa</b> → ' + (res.okStress ? 'condition vérifiée' : 'condition non vérifiée')) +
      (res.ys ? step(5, 'y″ = M / (E·I) → flèche', 'fmax = <b>' + fmt(res.fMax, 2) + ' mm</b> à x = ' + fmt(res.xfMax, 2) + ' m (y positif vers le haut)') : '') +
      '</div><div class="note' + (res.okStress ? '' : ' danger') + '">' +
      (res.okStress ? 'La section résiste au moment fléchissant maximal.' : 'La contrainte dépasse la contrainte admissible : choisissez une section plus grande ou un matériau plus résistant.') +
      '</div></div>';

    return main + steps;
  }

  function flexionViz(st, res) {
    const charts = [];
    charts.push('<div class="card viz-card"><div class="viz-head"><h3><span class="dot"></span>Schéma de la poutre</h3><span class="viz-tag">' + (res.support === 'cantilever' ? 'Encastrée' : '2 appuis simples') + '</span></div>' +
      '<div class="viz-body">' + RDM.draw.beamSchematic(st, res) + '</div></div>');

    charts.push('<div class="card viz-card"><div class="viz-head"><h3><span class="dot"></span>Effort tranchant T(x)</h3><span class="viz-tag">kN</span></div>' +
      '<div class="viz-body">' + RDM.draw.lineChart({
        points: res.xs.map(function (x, i) { return [x, res.Ts[i]]; }),
        color: 'var(--danger)', yUnit: 'kN', xUnit: 'm', xLabel: 'x', yLabel: 'T', height: 230, markLabel: 'Tmax ='
      }) + '</div></div>');

    charts.push('<div class="card viz-card"><div class="viz-head"><h3><span class="dot"></span>Moment fléchissant M(x)</h3><span class="viz-tag">kN·m</span></div>' +
      '<div class="viz-body">' + RDM.draw.lineChart({
        points: res.xs.map(function (x, i) { return [x, res.Ms[i]]; }),
        color: 'var(--primary)', yUnit: 'kN·m', xUnit: 'm', xLabel: 'x', yLabel: 'M', height: 230, markLabel: 'Mmax ='
      }) + '</div></div>');

    charts.push('<div class="card viz-card"><div class="viz-head"><h3><span class="dot"></span>Répartition des contraintes normales</h3><span class="viz-tag">σmax = ' + fmt(res.sigmaMax, 2) + ' MPa</span></div>' +
      '<div class="viz-body">' + RDM.draw.normalStressSection(res) + '</div></div>');

    if (res.ys) {
      charts.push('<div class="card viz-card"><div class="viz-head"><h3><span class="dot"></span>Déformée / flèche</h3><span class="viz-tag">bonus · mm</span></div>' +
        '<div class="viz-body">' + RDM.draw.lineChart({
          points: res.xs.map(function (x, i) { return [x, res.ys[i]]; }),
          color: 'var(--accent)', yUnit: 'mm', xUnit: 'm', xLabel: 'x', yLabel: 'y', height: 220, markLabel: 'fmax ='
        }) + '</div></div>');
    }
    return charts.join('');
  }

  /* ==================== DISPATCH ==================== */
  function results(module, st, res) {
    if (!res || res.ok === false) {
      return '<div class="card"><div class="card-title"><span class="dot"></span>Résultats</div><div class="note danger">' +
        esc(res && res.error ? res.error : 'Données invalides. Vérifiez les valeurs saisies.') + '</div></div>';
    }
    if (module === 'traction') return tractionResults(st, res);
    if (module === 'shear') return shearResults(st, res);
    if (module === 'torsion') return torsionResults(st, res);
    return flexionResults(st, res);
  }

  function viz(module, st, res) {
    if (!res || res.ok === false) return '';
    if (module === 'traction') return tractionViz(st, res);
    if (module === 'shear') return shearViz(st, res);
    if (module === 'torsion') return torsionViz(st, res);
    return flexionViz(st, res);
  }

  RDM.views.results = results;
  RDM.views.viz = viz;
})();
