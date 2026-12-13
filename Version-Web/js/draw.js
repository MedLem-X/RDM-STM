/* RDM STM by M. Lemsyeh — dessins SVG (schémas et diagrammes) */
(function () {
  const RDM = window.RDM;

  function fmt(v, d) {
    if (!Number.isFinite(v)) return '—';
    if (v !== 0 && Math.abs(v) < 0.01) return v.toExponential(1).replace('.', ',');
    return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: d == null ? 2 : d }).format(v);
  }

  function svg(inner, w, h) {
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" class="svg" xmlns="http://www.w3.org/2000/svg" role="img">' + inner + '</svg>';
  }

  function arrow(x1, y1, x2, y2, color, width, head) {
    width = width || 2.5;
    head = head || 9;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const h1x = x2 - head * Math.cos(ang - Math.PI / 7);
    const h1y = y2 - head * Math.sin(ang - Math.PI / 7);
    const h2x = x2 - head * Math.cos(ang + Math.PI / 7);
    const h2y = y2 - head * Math.sin(ang + Math.PI / 7);
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
      '" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round"/>' +
      '<polygon points="' + x2 + ',' + y2 + ' ' + h1x + ',' + h1y + ' ' + h2x + ',' + h2y +
      '" fill="' + color + '"/>';
  }

  function dimLine(x1, x2, y, label, color) {
    color = color || 'var(--muted)';
    return '<line x1="' + x1 + '" y1="' + (y - 6) + '" x2="' + x1 + '" y2="' + (y + 6) + '" stroke="' + color + '" stroke-width="1"/>' +
      '<line x1="' + x2 + '" y1="' + (y - 6) + '" x2="' + x2 + '" y2="' + (y + 6) + '" stroke="' + color + '" stroke-width="1"/>' +
      arrow(x1, y, x2, y, color, 1.4, 7) +
      arrow(x2, y, x1, y, color, 1.4, 7) +
      '<rect x="' + ((x1 + x2) / 2 - 34) + '" y="' + (y - 11) + '" width="68" height="18" rx="9" class="svg-tag"/>' +
      '<text x="' + ((x1 + x2) / 2) + '" y="' + (y + 4) + '" text-anchor="middle" class="svg-dim-text">' + label + '</text>';
  }

  /* ---------- Graphique cartésien générique ---------- */
  function lineChart(opts) {
    const W = 800, H = opts.height || 260;
    const pad = { l: 70, r: 26, t: 26, b: 42 };
    const pts = (opts.points || []).filter(function (p) { return Number.isFinite(p[0]) && Number.isFinite(p[1]); });
    if (!pts.length) return svg('<text x="400" y="130" text-anchor="middle" class="svg-empty">Aucune donnée</text>', W, H);

    let xmin = pts[0][0], xmax = pts[0][0], ymin = pts[0][1], ymax = pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      xmin = Math.min(xmin, pts[i][0]); xmax = Math.max(xmax, pts[i][0]);
      ymin = Math.min(ymin, pts[i][1]); ymax = Math.max(ymax, pts[i][1]);
    }
    if (opts.zero !== false) { ymin = Math.min(ymin, 0); ymax = Math.max(ymax, 0); }
    if (ymin === ymax) { ymin -= 1; ymax += 1; }
    const ypad = (ymax - ymin) * 0.14;
    ymin -= ypad; ymax += ypad;
    if (xmax === xmin) xmax = xmin + 1;

    const X = function (v) { return pad.l + (v - xmin) / (xmax - xmin) * (W - pad.l - pad.r); };
    const Y = function (v) { return H - pad.b - (v - ymin) / (ymax - ymin) * (H - pad.t - pad.b); };
    const color = opts.color || 'var(--primary)';

    let g = '';

    /* grille horizontale + labels */
    for (let i = 0; i <= 5; i++) {
      const val = ymin + (ymax - ymin) * i / 5;
      const y = Y(val);
      g += '<line x1="' + pad.l + '" y1="' + y + '" x2="' + (W - pad.r) + '" y2="' + y + '" class="svg-grid"/>';
      g += '<text x="' + (pad.l - 10) + '" y="' + (y + 4) + '" text-anchor="end" class="svg-tick">' + fmt(val, 2) + '</text>';
    }
    /* grille verticale + labels */
    for (let i = 0; i <= 5; i++) {
      const val = xmin + (xmax - xmin) * i / 5;
      const x = X(val);
      g += '<line x1="' + x + '" y1="' + pad.t + '" x2="' + x + '" y2="' + (H - pad.b) + '" class="svg-grid"/>';
      g += '<text x="' + x + '" y="' + (H - pad.b + 18) + '" text-anchor="middle" class="svg-tick">' + fmt(val, 2) + '</text>';
    }

    const y0 = Y(0);
    if (ymin < 0 && ymax > 0) {
      g += '<line x1="' + pad.l + '" y1="' + y0 + '" x2="' + (W - pad.r) + '" y2="' + y0 + '" class="svg-zero"/>';
    }

    const line = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(2) + ' ' + Y(p[1]).toFixed(2); }).join(' ');
    const area = 'M ' + X(pts[0][0]).toFixed(2) + ' ' + y0.toFixed(2) + ' ' +
      pts.map(function (p) { return 'L' + X(p[0]).toFixed(2) + ' ' + Y(p[1]).toFixed(2); }).join(' ') +
      ' L ' + X(pts[pts.length - 1][0]).toFixed(2) + ' ' + y0.toFixed(2) + ' Z';

    g += '<path d="' + area + '" fill="' + color + '" fill-opacity="0.13"/>';
    g += '<path d="' + line + '" fill="none" stroke="' + color + '" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>';

    if (opts.mark !== false) {
      let im = 0;
      for (let i = 1; i < pts.length; i++) {
        if (Math.abs(pts[i][1]) > Math.abs(pts[im][1])) im = i;
      }
      const px = X(pts[im][0]), py = Y(pts[im][1]);
      g += '<line x1="' + px + '" y1="' + py + '" x2="' + px + '" y2="' + y0 + '" stroke="' + color + '" stroke-width="1" stroke-dasharray="4 4" opacity="0.6"/>';
      g += '<circle cx="' + px + '" cy="' + py + '" r="5" fill="' + color + '" stroke="var(--surface)" stroke-width="2"/>';
      const label = (opts.markLabel || '') + ' ' + fmt(pts[im][1], 2) + (opts.yUnit ? ' ' + opts.yUnit : '');
      const bx = Math.min(Math.max(px - 70, pad.l + 4), W - pad.r - 150);
      g += '<rect x="' + bx + '" y="' + (pad.t + 4) + '" width="150" height="22" rx="6" class="svg-tag"/>';
      g += '<text x="' + (bx + 75) + '" y="' + (pad.t + 19) + '" text-anchor="middle" class="svg-note">' + label.trim() + '</text>';
    }

    if (opts.yLabel) {
      g += '<text x="' + pad.l + '" y="' + (pad.t - 8) + '" class="svg-axis-label">' + opts.yLabel + (opts.yUnit ? ' (' + opts.yUnit + ')' : '') + '</text>';
    }
    if (opts.xLabel) {
      g += '<text x="' + (W - pad.r) + '" y="' + (H - 8) + '" text-anchor="end" class="svg-axis-label">' + opts.xLabel + (opts.xUnit ? ' (' + opts.xUnit + ')' : '') + '</text>';
    }

    return svg(g, W, H);
  }

  /* ---------- Schéma poutre (flexion) ---------- */
  function beamSchematic(st, res) {
    const W = 800, H = 240;
    const x0 = 72, x1 = 728, y = 112;
    const L = res.L;
    const X = function (v) { return x0 + (v / L) * (x1 - x0); };
    let g = '';

    /* poutre */
    g += '<rect x="' + x0 + '" y="' + (y - 7) + '" width="' + (x1 - x0) + '" height="14" rx="5" class="svg-beam"/>';
    g += '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" class="svg-centerline"/>';

    /* appuis */
    if (res.support === 'simple') {
      /* A : appui simple (triangle) */
      g += '<path d="M ' + (x0 - 15) + ' ' + (y + 34) + ' L ' + (x0 + 15) + ' ' + (y + 34) + ' L ' + x0 + ' ' + (y + 10) + ' Z" class="svg-support"/>';
      g += '<line x1="' + (x0 - 22) + '" y1="' + (y + 36) + '" x2="' + (x0 + 22) + '" y2="' + (y + 36) + '" class="svg-ground"/>';
      g += '<text x="' + x0 + '" y="' + (y + 54) + '" text-anchor="middle" class="svg-support-label">A</text>';
      /* B : appui à rouleaux — triangle sommet en haut, deux rouleaux en dessous */
      g += '<path d="M ' + (x1 - 15) + ' ' + (y + 38) + ' L ' + (x1 + 15) + ' ' + (y + 38) + ' L ' + x1 + ' ' + (y + 10) + ' Z" class="svg-support"/>';
      g += '<circle cx="' + (x1 - 8) + '" cy="' + (y + 43) + '" r="5" class="svg-roller"/>';
      g += '<circle cx="' + (x1 + 8) + '" cy="' + (y + 43) + '" r="5" class="svg-roller"/>';
      g += '<line x1="' + (x1 - 24) + '" y1="' + (y + 49) + '" x2="' + (x1 + 24) + '" y2="' + (y + 49) + '" class="svg-ground"/>';
      g += '<text x="' + x1 + '" y="' + (y + 66) + '" text-anchor="middle" class="svg-support-label">B</text>';
    } else {
      /* encastrement */
      g += '<rect x="' + (x0 - 18) + '" y="' + (y - 46) + '" width="18" height="92" class="svg-wall"/>';
      for (let i = 0; i < 7; i++) {
        const yy = y - 40 + i * 13;
        g += '<line x1="' + (x0 - 18) + '" y1="' + yy + '" x2="' + (x0 - 2) + '" y2="' + (yy + 10) + '" class="svg-hatch"/>';
      }
      g += '<text x="' + (x0 - 26) + '" y="' + (y - 56) + '" text-anchor="middle" class="svg-support-label">Encastrement</text>';
    }

    /* charges */
    if (!res.loads.length) {
      g += '<text x="400" y="' + (y - 44) + '" text-anchor="middle" class="svg-empty">Aucune charge — ajoutez une charge</text>';
    }

    res.loads.forEach(function (l) {
      const color = 'var(--load)';
      if (l.type === 'point') {
        if (l.P === 0) return;
        const px = X(l.a);
        if (l.dir < 0) {
          g += arrow(px, y - 76, px, y - 10, color, 2.6, 10);
          g += '<text x="' + px + '" y="' + (y - 86) + '" text-anchor="middle" class="svg-load-label">' + fmt(l.P, 2) + ' kN</text>';
        } else {
          g += arrow(px, y - 10, px, y - 76, color, 2.6, 10);
          g += '<text x="' + px + '" y="' + (y - 86) + '" text-anchor="middle" class="svg-load-label">' + fmt(l.P, 2) + ' kN</text>';
        }
        g += '<line x1="' + px + '" y1="' + (y + 8) + '" x2="' + px + '" y2="' + (y + 16) + '" class="svg-tick-mark"/>';
      } else {
        if (l.q === 0 || l.len <= 0) return;
        const xa = X(l.a), xb = X(l.b);
        const top = y - 62;
        g += '<line x1="' + xa + '" y1="' + top + '" x2="' + xb + '" y2="' + top + '" class="svg-load-line"/>';
        const count = Math.max(2, Math.min(12, Math.round((xb - xa) / 26)));
        for (let i = 0; i <= count; i++) {
          const px = xa + (xb - xa) * i / count;
          if (l.dir < 0) g += arrow(px, top, px, y - 10, color, 1.6, 7);
          else g += arrow(px, y - 10, px, top, color, 1.6, 7);
        }
        g += '<text x="' + ((xa + xb) / 2) + '" y="' + (top - 10) + '" text-anchor="middle" class="svg-load-label">' + fmt(l.q, 2) + ' kN/m</text>';
        g += '<line x1="' + xa + '" y1="' + (y + 8) + '" x2="' + xa + '" y2="' + (y + 16) + '" class="svg-tick-mark"/>';
        g += '<line x1="' + xb + '" y1="' + (y + 8) + '" x2="' + xb + '" y2="' + (y + 16) + '" class="svg-tick-mark"/>';
      }
    });

    /* cote longueur */
    g += dimLine(x0, x1, 208, 'L = ' + fmt(L, 2) + ' m');

    return svg(g, W, H);
  }

  /* ---------- Traction / compression ---------- */
  function tractionSchema(st, res) {
    const W = 800, H = 220;
    const xa = 190, xb = 610, y = 96, hh = 48;
    const color = res.type === 'compression' ? 'var(--danger)' : 'var(--primary)';
    let g = '';

    g += '<text x="400" y="36" text-anchor="middle" class="svg-title">' +
      (res.type === 'compression' ? 'Compression simple' : 'Traction simple') + '</text>';
    g += '<rect x="' + xa + '" y="' + (y - hh / 2) + '" width="' + (xb - xa) + '" height="' + hh + '" rx="8" class="svg-bar"/>';
    g += '<line x1="' + xa + '" y1="' + y + '" x2="' + xb + '" y2="' + y + '" class="svg-centerline"/>';

    if (res.type === 'compression') {
      g += arrow(xa - 62, y, xa - 4, y, color, 3, 11);
      g += arrow(xb + 62, y, xb + 4, y, color, 3, 11);
    } else {
      g += arrow(xa - 4, y, xa - 62, y, color, 3, 11);
      g += arrow(xb + 4, y, xb + 62, y, color, 3, 11);
    }
    g += '<text x="400" y="' + (y - hh / 2 - 22) + '" text-anchor="middle" class="svg-load-label">N = ' + fmt(res.Nmag, 2) + ' kN</text>';
    g += '<text x="400" y="' + (y + hh / 2 + 26) + '" text-anchor="middle" class="svg-note">S = ' + fmt(res.sec.A, 0) + ' mm²</text>';
    g += dimLine(xa, xb, 184, 'L = ' + fmt(res.L, 2) + ' m');

    return svg(g, W, H);
  }

  /* ---------- Cisaillement ---------- */
  function shearSchema(st, res) {
    const W = 800, H = 240;
    let g = '';

    if (res.mode === 'rivet') {
      const xTop1 = 120, xTop2 = 520, xBot1 = 280, xBot2 = 680;
      const yTop = 72, yBot = 104, th = 18;
      g += '<text x="400" y="32" text-anchor="middle" class="svg-title">Assemblage riveté — cisaillement des rivets</text>';
      g += '<rect x="' + xTop1 + '" y="' + yTop + '" width="' + (xTop2 - xTop1) + '" height="' + th + '" rx="3" class="svg-plate"/>';
      g += '<rect x="' + xBot1 + '" y="' + yBot + '" width="' + (xBot2 - xBot1) + '" height="' + th + '" rx="3" class="svg-plate"/>';

      const ov1 = xBot1, ov2 = xTop2;
      const count = Math.min(6, Math.max(1, Math.round(res.n)));
      for (let i = 0; i < count; i++) {
        const cx = count === 1 ? (ov1 + ov2) / 2 : ov1 + 28 + (ov2 - ov1 - 56) * i / (count - 1);
        const cy = (yTop + th + yBot) / 2;
        g += '<circle cx="' + cx + '" cy="' + cy + '" r="11" class="svg-rivet"/>';
        g += '<circle cx="' + cx + '" cy="' + cy + '" r="4" class="svg-rivet-hole"/>';
      }
      g += arrow(xTop1 + 150, yTop - 18, xTop1 + 30, yTop - 18, 'var(--load)', 2.6, 10);
      g += arrow(xBot2 - 150, yBot + th + 20, xBot2 - 30, yBot + th + 20, 'var(--load)', 2.6, 10);
      g += '<text x="' + (xTop1 + 92) + '" y="' + (yTop - 28) + '" text-anchor="middle" class="svg-load-label">F</text>';
      g += '<text x="' + (xBot2 - 92) + '" y="' + (yBot + th + 42) + '" text-anchor="middle" class="svg-load-label">F</text>';
      g += '<text x="400" y="' + (yBot + th + 58) + '" text-anchor="middle" class="svg-note">n = ' + res.n + ' rivet(s) · m = ' + res.planes + ' plan(s) · d = ' + fmt(res.d, 1) + ' mm</text>';
      g += '<text x="400" y="' + (yTop - 46) + '" text-anchor="middle" class="svg-note">τ = F / (n · m · S)</text>';
    } else {
      g += '<text x="400" y="32" text-anchor="middle" class="svg-title">Élément de volume soumis au cisaillement</text>';
      const cx = 300, cy = 112, w = 190, h = 92;
      g += '<rect x="' + (cx - w / 2) + '" y="' + (cy - h / 2) + '" width="' + w + '" height="' + h + '" rx="4" class="svg-plate"/>';
      g += '<line x1="' + (cx - w / 2) + '" y1="' + cy + '" x2="' + (cx + w / 2) + '" y2="' + cy + '" class="svg-dashed"/>';
      g += arrow(cx - w / 2 - 8, cy - h / 2, cx + w / 2 + 8, cy - h / 2, 'var(--load)', 2.6, 10);
      g += arrow(cx + w / 2 + 8, cy + h / 2, cx - w / 2 - 8, cy + h / 2, 'var(--load)', 2.6, 10);
      g += '<text x="' + (cx + w / 2 + 18) + '" y="' + (cy - h / 2 - 10) + '" text-anchor="end" class="svg-load-label">T</text>';
      g += '<text x="' + (cx - w / 2 - 18) + '" y="' + (cy + h / 2 + 14) + '" class="svg-load-label">T</text>';
      g += '<text x="' + (cx + w / 2 + 26) + '" y="' + (cy + 4) + '" class="svg-note">τ = T / S</text>';

      /* répartition moyenne */
      const bx = 560, by = 74, bw = 150, bh = 96;
      g += '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" rx="4" class="svg-plot-frame"/>';
      g += '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" class="svg-stress-fill"/>';
      g += '<line x1="' + bx + '" y1="' + (by + bh / 2) + '" x2="' + (bx + bw) + '" y2="' + (by + bh / 2) + '" class="svg-dashed"/>';
      g += '<text x="' + (bx + bw / 2) + '" y="' + (by + bh + 20) + '" text-anchor="middle" class="svg-note">τ moyenne</text>';
      g += '<text x="' + (bx + bw / 2) + '" y="' + (by - 12) + '" text-anchor="middle" class="svg-load-label">' + fmt(res.tau, 1) + ' MPa</text>';
    }

    return svg(g, W, H);
  }

  /* ---------- Torsion ---------- */
  function curvedArrow(cx, cy, r, a1, a2, color) {
    const rad = Math.PI / 180;
    const x1 = cx + r * Math.cos(a1 * rad);
    const y1 = cy + r * Math.sin(a1 * rad);
    const x2 = cx + r * Math.cos(a2 * rad);
    const y2 = cy + r * Math.sin(a2 * rad);
    const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
    const sweep = a2 > a1 ? 1 : 0;
    const tx = -Math.sin(a2 * rad);
    const ty = Math.cos(a2 * rad);
    const ang = Math.atan2(ty, tx);
    const h1x = x2 - 10 * Math.cos(ang - Math.PI / 7);
    const h1y = y2 - 10 * Math.sin(ang - Math.PI / 7);
    const h2x = x2 - 10 * Math.cos(ang + Math.PI / 7);
    const h2y = y2 - 10 * Math.sin(ang + Math.PI / 7);
    return '<path d="M ' + x1 + ' ' + y1 + ' A ' + r + ' ' + r + ' 0 ' + large + ' ' + sweep + ' ' + x2 + ' ' + y2 +
      '" fill="none" stroke="' + color + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<polygon points="' + x2 + ',' + y2 + ' ' + h1x + ',' + h1y + ' ' + h2x + ',' + h2y + '" fill="' + color + '"/>';
  }

  function torsionSchema(st, res) {
    const W = 800, H = 240;
    const xa = 190, xb = 610, y = 104, hh = 56;
    let g = '';
    g += '<text x="400" y="36" text-anchor="middle" class="svg-title">Arbre soumis à un couple de torsion</text>';
    g += '<rect x="' + xa + '" y="' + (y - hh / 2) + '" width="' + (xb - xa) + '" height="' + hh + '" rx="10" class="svg-shaft"/>';
    g += '<line x1="' + xa + '" y1="' + y + '" x2="' + xb + '" y2="' + y + '" class="svg-centerline"/>';
    g += '<ellipse cx="' + xa + '" cy="' + y + '" rx="10" ry="' + (hh / 2) + '" class="svg-shaft-end"/>';
    g += '<ellipse cx="' + xb + '" cy="' + y + '" rx="10" ry="' + (hh / 2) + '" class="svg-shaft-end"/>';

    g += curvedArrow(xa, y, 64, -150, -30, 'var(--accent)');
    g += curvedArrow(xb, y, 64, 30, 150, 'var(--accent)');
    g += '<text x="' + (xa - 86) + '" y="' + (y + 4) + '" text-anchor="middle" class="svg-load-label">Mt</text>';
    g += '<text x="' + (xb + 86) + '" y="' + (y + 4) + '" text-anchor="middle" class="svg-load-label">Mt</text>';
    g += '<text x="400" y="' + (y - hh / 2 - 34) + '" text-anchor="middle" class="svg-load-label">Mt = ' + fmt(res.Mt, 2) + ' N·m</text>';
    g += '<text x="400" y="' + (y + hh / 2 + 30) + '" text-anchor="middle" class="svg-note">θ = Mt / (G · I0) · φ = θ · L</text>';
    g += dimLine(xa, xb, 200, 'L = ' + fmt(res.L, 2) + ' m');
    return svg(g, W, H);
  }

  function torsionSection(res) {
    const W = 640, H = 400;
    const cx = 300, cy = 200, R = 130;
    const isTube = res.sec.type === 'tube';
    const ratioIn = isTube ? Math.min(0.98, Math.max(0, (res.sec.di || 0) / (res.sec.h || 1))) : 0;
    const rIn = R * ratioIn;
    const Lmax = R * 0.92;
    const accent = 'var(--accent)';
    let g = '';

    /* ---------- Section circulaire ---------- */
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" class="svg-shaft-section"/>';
    if (isTube) {
      /* Le trou central ne transmet aucune contrainte. */
      g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + rIn.toFixed(2) + '" fill="var(--surface)" stroke="' + accent + '" stroke-width="2"/>';
    }

    /* ---------- Axes Y (vertical) et Z (horizontal) ---------- */
    g += '<line x1="' + cx + '" y1="' + (cy + R + 14) + '" x2="' + cx + '" y2="' + (cy - R - 14) + '" class="svg-dashed"/>';
    g += '<polygon points="' + cx + ',' + (cy - R - 26) + ' ' + (cx - 5) + ',' + (cy - R - 16) + ' ' + (cx + 5) + ',' + (cy - R - 16) + '" fill="var(--border-strong)"/>';
    g += '<text x="' + (cx + 10) + '" y="' + (cy - R - 24) + '" class="svg-note">Y</text>';

    g += '<line x1="' + (cx + R + 14) + '" y1="' + cy + '" x2="' + (cx - R - 14) + '" y2="' + cy + '" class="svg-dashed"/>';
    g += '<polygon points="' + (cx - R - 26) + ',' + cy + ' ' + (cx - R - 16) + ',' + (cy - 5) + ' ' + (cx - R - 16) + ',' + (cy + 5) + '" fill="var(--border-strong)"/>';
    g += '<text x="' + (cx - R - 30) + '" y="' + (cy + 4) + '" text-anchor="end" class="svg-note">Z</text>';

    /* ---------- Centre G et rayons ---------- */
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="3" class="svg-center-dot"/>';
    g += '<text x="' + (cx + 9) + '" y="' + (cy + 4) + '" class="svg-note">G</text>';
    g += '<text x="' + (cx + R + 8) + '" y="' + (cy - R + 14) + '" class="svg-note">R = ' + fmt(res.sec.R, 1) + ' mm</text>';
    if (isTube) {
      g += '<text x="' + (cx + 9) + '" y="' + (cy + 20) + '" class="svg-note">r = ' + fmt(res.sec.di / 2, 1) + ' mm</text>';
    }

    /* ---------- Répartition des contraintes tangentielles ----------
       Flèches horizontales le long du diamètre vertical :
       au-dessus de G elles pointent vers la gauche, au-dessous vers la droite.
       Leur longueur est proportionnelle à ρ. */
    const t0 = isTube ? ratioIn : 0.18;
    const n = isTube ? 3 : 5;

    /* Droite en pointillés joignant les extrémités des deux flèches τmax. */
    g += '<line x1="' + (cx - Lmax) + '" y1="' + (cy - R) + '" x2="' + (cx + Lmax) + '" y2="' + (cy + R) + '" class="svg-dashed"/>';
    let mStation = null;
    for (let i = 0; i < n; i++) {
      const t = t0 + (1 - t0) * i / (n - 1);
      const len = Lmax * t;
      const yUp = cy - R * t;
      const yDn = cy + R * t;
      g += arrow(cx, yUp, cx - len, yUp, accent, 2, 7);
      g += arrow(cx, yDn, cx + len, yDn, accent, 2, 7);
      if (i === n - 2) mStation = { t: t, len: len, yUp: yUp };
    }

    /* τmax aux deux extrémités. */
    g += '<text x="' + (cx - Lmax - 12) + '" y="' + (cy - R + 4) + '" text-anchor="end" class="svg-load-label">τmax = ' + fmt(res.tau, 2) + ' MPa</text>';
    g += '<text x="' + (cx + Lmax + 12) + '" y="' + (cy + R + 4) + '" class="svg-load-label">τmax = ' + fmt(res.tau, 2) + ' MPa</text>';

    if (isTube) {
      /* Contrainte au rayon intérieur r. */
      g += '<text x="' + (cx - Lmax * ratioIn - 12) + '" y="' + (cy - R * ratioIn + 4) + '" text-anchor="end" class="svg-note">τ(r) = ' + fmt(res.tau * ratioIn, 2) + ' MPa</text>';
    } else if (mStation) {
      /* Point M et contrainte τM, comme sur le schéma de référence. */
      g += '<circle cx="' + cx + '" cy="' + mStation.yUp + '" r="2.5" class="svg-center-dot"/>';
      g += '<text x="' + (cx + 8) + '" y="' + (mStation.yUp - 6) + '" class="svg-note">M</text>';
      g += '<text x="' + (cx - mStation.len - 12) + '" y="' + (mStation.yUp + 4) + '" text-anchor="end" class="svg-note">τM = ' + fmt(res.tau * mStation.t, 2) + ' MPa</text>';
    }

    /* Légende et formule. */
    g += '<text x="' + cx + '" y="' + (H - 34) + '" text-anchor="middle" class="svg-note">La longueur des flèches est proportionnelle à ρ ; leur sens change de part et d’autre du centre.</text>';
    g += '<text x="' + cx + '" y="' + (H - 12) + '" text-anchor="middle" class="svg-note">τ(ρ) = Mt · ρ / I0</text>';

    return svg(g, W, H);
  }

  /* ---------- Répartition des contraintes normales (flexion) ----------
     Coupe transversale (zones comprimée / tendue) + poutre en élévation avec
     la distribution linéaire σ = Mfz · y / Igz : compression d’un côté de
     l’axe neutre, traction de l’autre, σmax aux fibres extrêmes. */
  function normalStressSection(res) {
    const W = 800, H = 404;
    const cy = 186;               /* axe neutre (G, z) */
    const hh = 90;                /* demi-hauteur de la poutre dessinée */
    const cxS = 150;              /* centre de la coupe transversale */
    const xB0 = 352, xB1 = 664;   /* poutre : début / section de coupe */
    const Lmax = 90;              /* longueur graphique de σmax */
    const accent = 'var(--accent)';
    const sec = res.sec;

    /* Coupe dessinée aux proportions réelles, dans une boîte de 120 × 2·hh. */
    const scale = Math.min(120 / Math.max(1, sec.b), (2 * hh) / Math.max(1, sec.h));
    const bw = sec.b * scale;
    const hhS = sec.h * scale / 2;
    const halfW = bw / 2;

    /* Pour Mfz > 0 (moment positif) la fibre supérieure est comprimée. */
    const topCompressed = res.Mmax >= 0;
    const sTop = topCompressed ? -1 : 1;   /* sens des flèches en partie haute */
    const sBot = -sTop;
    const zoneTop = topCompressed ? 'zone comprimée' : 'zone tendue';
    const zoneBot = topCompressed ? 'zone tendue' : 'zone comprimée';
    let g = '';

    /* ==================== Coupe transversale ==================== */
    if (sec.type === 'circle' || sec.type === 'tube') {
      g += '<ellipse cx="' + cxS + '" cy="' + cy + '" rx="' + halfW.toFixed(1) + '" ry="' + hhS.toFixed(1) + '" class="svg-shaft-section"/>';
      if (sec.type === 'tube') {
        const ri = Math.min(0.95, Math.max(0, (sec.di || 0) / Math.max(1e-6, sec.h)));
        g += '<ellipse cx="' + cxS + '" cy="' + cy + '" rx="' + (halfW * ri).toFixed(1) + '" ry="' + (hhS * ri).toFixed(1) + '" fill="var(--surface)" stroke="' + accent + '" stroke-width="2"/>';
      }
    } else if (sec.type === 'ipe') {
      const tw = Math.max(2.5, 0.030 * sec.h) * scale / 2;
      const tf = Math.max(3.5, 0.085 * sec.b) * scale;
      const xl = (cxS - halfW).toFixed(1), xr = (cxS + halfW).toFixed(1);
      const xtl = (cxS - tw).toFixed(1), xtr = (cxS + tw).toFixed(1);
      const yt = (cy - hhS).toFixed(1), yb = (cy + hhS).toFixed(1);
      const yti = (cy - hhS + tf).toFixed(1), ybi = (cy + hhS - tf).toFixed(1);
      g += '<path d="M ' + xl + ' ' + yt + ' L ' + xr + ' ' + yt + ' L ' + xr + ' ' + yti +
        ' L ' + xtr + ' ' + yti + ' L ' + xtr + ' ' + ybi + ' L ' + xr + ' ' + ybi + ' L ' + xr + ' ' + yb +
        ' L ' + xl + ' ' + yb + ' L ' + xl + ' ' + ybi + ' L ' + xtl + ' ' + ybi + ' L ' + xtl + ' ' + yti +
        ' L ' + xl + ' ' + yti + ' Z" class="svg-shaft-section"/>';
    } else {
      g += '<rect x="' + (cxS - halfW).toFixed(1) + '" y="' + (cy - hhS).toFixed(1) + '" width="' + bw.toFixed(1) +
        '" height="' + (2 * hhS).toFixed(1) + '" class="svg-shaft-section"/>';
    }

    /* Axe neutre et centre G. */
    g += '<line x1="' + (cxS - halfW - 16) + '" y1="' + cy + '" x2="' + (cxS + halfW + 16) + '" y2="' + cy + '" class="svg-dashed"/>';
    g += '<circle cx="' + cxS + '" cy="' + cy + '" r="2.6" class="svg-center-dot"/>';
    g += '<text x="' + (cxS + 7) + '" y="' + (cy - 6) + '" class="svg-note">G</text>';

    /* Axes Y (vers le haut) et Z (vers la gauche). */
    g += arrow(cxS, cy - hhS - 12, cxS, cy - hhS - 46, 'var(--border-strong)', 1.3, 7);
    g += '<text x="' + (cxS + 8) + '" y="' + (cy - hhS - 38) + '" class="svg-note">Y</text>';
    g += arrow(cxS - halfW - 12, cy, cxS - halfW - 50, cy, 'var(--border-strong)', 1.3, 7);
    g += '<text x="' + (cxS - halfW - 58) + '" y="' + (cy + 4) + '" text-anchor="end" class="svg-note">Z</text>';

    /* Cote des deux zones, à droite de la coupe. */
    const zx = cxS + halfW + 18;
    g += '<line x1="' + zx + '" y1="' + (cy - hhS) + '" x2="' + zx + '" y2="' + (cy + hhS) + '" class="svg-axis"/>';
    g += '<line x1="' + (zx - 4) + '" y1="' + (cy - hhS) + '" x2="' + (zx + 4) + '" y2="' + (cy - hhS) + '" class="svg-axis"/>';
    g += '<line x1="' + (zx - 4) + '" y1="' + cy + '" x2="' + (zx + 4) + '" y2="' + cy + '" class="svg-axis"/>';
    g += '<line x1="' + (zx - 4) + '" y1="' + (cy + hhS) + '" x2="' + (zx + 4) + '" y2="' + (cy + hhS) + '" class="svg-axis"/>';
    g += '<text x="' + (zx + 9) + '" y="' + (cy - Math.max(hhS / 2, 17) + 4) + '" class="svg-note">' + zoneTop + '</text>';
    g += '<text x="' + (zx + 9) + '" y="' + (cy + Math.max(hhS / 2, 17) + 4) + '" class="svg-note">' + zoneBot + '</text>';

    /* ==================== Poutre en élévation ==================== */
    g += '<rect x="' + xB0 + '" y="' + (cy - hh) + '" width="' + (xB1 - xB0) + '" height="' + (2 * hh) + '" rx="3" class="svg-beam"/>';
    g += '<line x1="' + xB0 + '" y1="' + cy + '" x2="' + xB1 + '" y2="' + cy + '" class="svg-centerline"/>';
    g += '<text x="' + (xB0 + 84) + '" y="' + (cy - 12) + '" text-anchor="middle" class="svg-note">Poutre</text>';

    /* Triangles de contrainte : compression d’un côté, traction de l’autre. */
    const tipT = xB1 + sTop * Lmax;
    const tipB = xB1 + sBot * Lmax;
    g += '<polygon points="' + xB1 + ',' + (cy - hh) + ' ' + tipT + ',' + (cy - hh) + ' ' + xB1 + ',' + cy + '" class="svg-stress-tri"/>';
    g += '<polygon points="' + xB1 + ',' + cy + ' ' + xB1 + ',' + (cy + hh) + ' ' + tipB + ',' + (cy + hh) + '" class="svg-stress-tri"/>';

    /* Flèches : longueur proportionnelle à la distance à l’axe neutre. */
    for (let i = 1; i <= 6; i++) {
      const t = i / 6;
      const len = Lmax * t;
      const yUp = cy - hh * t;
      const yDn = cy + hh * t;
      g += arrow(xB1, yUp, xB1 + sTop * len, yUp, accent, 1.8, 6);
      g += arrow(xB1, yDn, xB1 + sBot * len, yDn, accent, 1.8, 6);
    }

    /* σmax aux fibres extrêmes (placé du côté libre). */
    const topRight = sTop < 0;
    g += '<text x="' + (topRight ? xB1 + 12 : xB0 + 8) + '" y="' + (cy - hh - 9) +
      '" class="svg-load-label">σmax = ' + fmt(res.sigmaMax, 2) + ' MPa</text>';
    const botRight = sBot < 0;
    g += '<text x="' + (botRight ? xB1 + 12 : xB0 + 8) + '" y="' + (cy + hh + 20) +
      '" class="svg-load-label">σmax = ' + fmt(res.sigmaMax, 2) + ' MPa</text>';

    /* Axe X et moment fléchissant Mfz. */
    g += arrow(xB1, cy, xB1 + 64, cy, 'var(--border-strong)', 1.3, 7);
    g += '<text x="' + (xB1 + 72) + '" y="' + (cy + 4) + '" class="svg-note">X</text>';
    g += arrow(xB1, cy - hh - 10, xB1, cy - hh - 48, 'var(--border-strong)', 1.3, 7);
    g += '<text x="' + (xB1 + 8) + '" y="' + (cy - hh - 40) + '" class="svg-note">Y</text>';

    /* Symbole du moment (arc fléché) au-dessus de la section de coupe. */
    const mx = xB1 - 36, my = cy - hh - 30, mr = 13;
    const ma = 120 * Math.PI / 180, mb = -60 * Math.PI / 180;
    const m1x = (mx + mr * Math.cos(ma)).toFixed(1), m1y = (my + mr * Math.sin(ma)).toFixed(1);
    const m2x = mx + mr * Math.cos(mb), m2y = my + mr * Math.sin(mb);
    g += '<path d="M ' + m1x + ' ' + m1y + ' A ' + mr + ' ' + mr + ' 0 0 1 ' + m2x.toFixed(1) + ' ' + m2y.toFixed(1) +
      '" fill="none" stroke="var(--border-strong)" stroke-width="1.4"/>';
    const mtx = -Math.sin(mb), mty = Math.cos(mb);
    const mnx = Math.cos(mb), mny = Math.sin(mb);
    g += '<polygon points="' + m2x.toFixed(1) + ',' + m2y.toFixed(1) + ' ' +
      (m2x - 8 * mtx + 3.2 * mnx).toFixed(1) + ',' + (m2y - 8 * mty + 3.2 * mny).toFixed(1) + ' ' +
      (m2x - 8 * mtx - 3.2 * mnx).toFixed(1) + ',' + (m2y - 8 * mty - 3.2 * mny).toFixed(1) +
      '" fill="var(--border-strong)"/>';
    g += '<text x="' + (mx - mr - 6) + '" y="' + (my + 4) + '" text-anchor="end" class="svg-note">M<tspan dy="3" font-size="9">fz</tspan></text>';

    /* Longueur et formule. */
    g += dimLine(xB0, xB1, cy + hh + 44, 'x');
    g += '<text x="' + (W / 2) + '" y="' + (H - 12) + '" text-anchor="middle" class="svg-note">σ = Mfz · y / Igz — répartition linéaire, nulle sur l’axe neutre (G, z)</text>';

    return svg(g, W, H);
  }

  RDM.draw = {
    lineChart: lineChart,
    beamSchematic: beamSchematic,
    tractionSchema: tractionSchema,
    shearSchema: shearSchema,
    torsionSchema: torsionSchema,
    torsionSection: torsionSection,
    normalStressSection: normalStressSection
  };
})();
