/* RDM STM by M. Lemsyeh — moteur de calcul */
(function () {
  const RDM = window.RDM;
  const D = RDM.data;

  function num(v, fallback) {
    if (typeof v === 'number') return Number.isFinite(v) ? v : (fallback || 0);
    const n = parseFloat(String(v == null ? '' : v).replace(',', '.').replace(/\s/g, ''));
    return Number.isFinite(n) ? n : (fallback || 0);
  }

  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }

  function materialOf(st) {
    if (st.material === 'CUSTOM') {
      return {
        label: 'Personnalisé',
        E: Math.max(1, num(st.customE, 210000)),
        G: Math.max(1, num(st.customG, 81000)),
        Re: Math.max(1, num(st.customRe, 235)),
        rho: Math.max(0, num(st.customRho, 7850))
      };
    }
    return D.materials[st.material] || D.materials.S235;
  }

  function sectionOf(st) {
    const type = st.section || 'rect';
    const dims = st.dims || {};

    if (type === 'rect' || type === 'square') {
      const b = Math.max(0.1, type === 'square' ? num(dims.a, 50) : num(dims.b, 60));
      const h = Math.max(0.1, type === 'square' ? num(dims.a, 50) : num(dims.h, 100));
      const A = b * h;
      const I = (b * h * h * h) / 12;
      return {
        type: type,
        label: type === 'square' ? 'Carré' : 'Rectangle',
        A: A, I: I, W: I / (h / 2),
        I0: (b * h * (b * b + h * h)) / 12,
        R: h / 2, v: h / 2, h: h, b: b,
        shearFactor: 1.5, torsionOk: false, dims: dims
      };
    }

    if (type === 'circle') {
      const d = Math.max(0.1, num(dims.d, 40));
      const A = Math.PI * d * d / 4;
      const I = Math.PI * Math.pow(d, 4) / 64;
      return {
        type: type, label: 'Cercle plein',
        A: A, I: I, W: Math.PI * Math.pow(d, 3) / 32,
        I0: Math.PI * Math.pow(d, 4) / 32,
        R: d / 2, v: d / 2, h: d, b: d,
        shearFactor: 4 / 3, torsionOk: true, dims: dims
      };
    }

    if (type === 'tube') {
      const De = Math.max(1, num(dims.D, 60));
      let di = Math.max(0, num(dims.d, 50));
      if (di >= De) di = De * 0.8;
      const A = Math.PI * (De * De - di * di) / 4;
      const I = Math.PI * (Math.pow(De, 4) - Math.pow(di, 4)) / 64;
      return {
        type: type, label: 'Tube circulaire',
        A: A, I: I, W: 2 * I / De,
        I0: 2 * I,
        R: De / 2, v: De / 2, h: De, b: De, di: di,
        shearFactor: 2, torsionOk: true, dims: { D: De, d: di }
      };
    }

    /* IPE */
    let profile = (dims.profile || 'IPE 200');
    let p = null;
    for (let i = 0; i < D.ipe.length; i++) {
      if (D.ipe[i].name === profile) { p = D.ipe[i]; break; }
    }
    if (!p) p = D.ipe[5];
    return {
      type: 'ipe', label: p.name,
      A: p.A, I: p.I, W: p.W, I0: null,
      R: p.h / 2, v: p.h / 2, h: p.h, b: p.b,
      shearFactor: 1.2, torsionOk: false,
      profile: p, dims: { profile: p.name }
    };
  }

  function tauAdmOf(mat, st) {
    const s = Math.max(0.1, num(st.safety, 1.5));
    const criterion = st.tauCriterion || 'mises';
    if (criterion === 'tresca') return mat.Re / (s * 2);
    return mat.Re / (s * Math.sqrt(3));
  }

  function calcTraction(st) {
    const mat = materialOf(st);
    const sec = sectionOf(st);
    const Nmag = Math.abs(num(st.N, 0));
    const L = Math.max(0, num(st.L, 0));
    const s = Math.max(0.1, num(st.safety, 1.5));
    const sign = st.type === 'compression' ? -1 : 1;
    const N = sign * Nmag * 1000;
    const sigma = N / sec.A;
    const sigmaAbs = Math.abs(sigma);
    const sigmaAdm = mat.Re / s;
    const eps = sigma / mat.E;
    const dL = N * (L * 1000) / (mat.E * sec.A);
    const ratio = sigmaAdm > 0 ? sigmaAbs / sigmaAdm : Infinity;
    const energy = 0.5 * Math.abs(N) * Math.abs(dL) / 1000;

    return {
      ok: true,
      mat: mat, sec: sec, s: s, L: L,
      type: st.type === 'compression' ? 'compression' : 'traction',
      N: N, Nmag: Nmag,
      sigma: sigma, sigmaAbs: sigmaAbs, sigmaAdm: sigmaAdm,
      eps: eps, dL: dL, ratio: ratio,
      okStress: sigmaAbs <= sigmaAdm + 1e-9,
      margin: (1 - ratio) * 100,
      energy: energy
    };
  }

  function calcShear(st) {
    const mat = materialOf(st);
    const s = Math.max(0.1, num(st.safety, 1.5));
    const tauAdm = tauAdmOf(mat, st);
    const mode = st.mode === 'rivet' ? 'rivet' : 'section';
    let tau, tauAvg, tauMax, area, F, n, planes, d, e, bearing = null, sec = null;

    if (mode === 'rivet') {
      F = Math.abs(num(st.F, 0)) * 1000;
      n = Math.max(1, Math.round(num(st.n, 1)));
      planes = Math.max(1, Math.round(num(st.planes, 1)));
      d = Math.max(0.1, num(st.d, 12));
      e = Math.max(0.1, num(st.e, 8));
      area = Math.PI * d * d / 4;
      tauAvg = F / (n * planes * area);
      tauMax = tauAvg;
      tau = tauAvg;
      bearing = F / (n * d * e);
    } else {
      F = Math.abs(num(st.T, 0)) * 1000;
      sec = sectionOf(st);
      area = sec.A;
      tauAvg = F / area;
      tauMax = tauAvg * (sec.shearFactor || 1);
      tau = (st.shearHyp === 'max') ? tauMax : tauAvg;
      n = 1;
      planes = 1;
    }

    const ratio = tauAdm > 0 ? tau / tauAdm : Infinity;
    return {
      ok: true, mode: mode, mat: mat, sec: sec, s: s,
      F: F, n: n, planes: planes, d: d, e: e,
      area: area, tau: tau, tauAvg: tauAvg, tauMax: tauMax,
      tauAdm: tauAdm, bearing: bearing,
      ratio: ratio, okStress: tau <= tauAdm + 1e-9,
      margin: (1 - ratio) * 100,
      forcePerRivet: mode === 'rivet' ? F / n : null
    };
  }

  function calcTorsion(st) {
    const mat = materialOf(st);
    const sec = sectionOf(st);
    const s = Math.max(0.1, num(st.safety, 1.5));
    if (!sec.torsionOk) {
      return { ok: false, error: 'La torsion simple est étudiée uniquement pour les sections circulaires (pleines ou creuses).' };
    }
    const L = Math.max(0, num(st.L, 1));
    let Mt, omega = null, P = null;

    if (st.mode === 'power') {
      P = Math.max(0, num(st.P, 0));
      const rpm = Math.max(0.1, num(st.rpm, 1500));
      omega = 2 * Math.PI * rpm / 60;
      Mt = (P * 1000) / omega;
    } else {
      Mt = Math.abs(num(st.Mt, 0));
    }

    const MtNmm = Mt * 1000;
    const tau = MtNmm * sec.R / sec.I0;
    const tauAdm = tauAdmOf(mat, st);
    const theta = MtNmm / (mat.G * sec.I0);
    const thetaPerM = theta * 1000;
    const thetaDegPerM = thetaPerM * 180 / Math.PI;
    const phi = theta * L * 1000;
    const phiDeg = phi * 180 / Math.PI;
    const MtAdm = tauAdm * sec.I0 / sec.R / 1000;
    const Padm = omega ? (MtAdm * omega / 1000) : null;
    const ratio = tauAdm > 0 ? tau / tauAdm : Infinity;

    return {
      ok: true, mat: mat, sec: sec, s: s, L: L,
      mode: st.mode === 'power' ? 'power' : 'couple',
      Mt: Mt, P: P, omega: omega,
      tau: tau, tauAdm: tauAdm, ratio: ratio,
      okStress: tau <= tauAdm + 1e-9,
      margin: (1 - ratio) * 100,
      thetaPerM: thetaPerM, thetaDegPerM: thetaDegPerM,
      phi: phi, phiDeg: phiDeg,
      MtAdm: MtAdm, Padm: Padm,
      GIt: mat.G * sec.I0
    };
  }

  function normalizeLoads(st, L) {
    const arr = Array.isArray(st.loads) ? st.loads : [];
    return arr.map(function (l, i) {
      const dir = l.dir === 'up' ? 1 : -1;
      if (l.type === 'udl') {
        let a = clamp(num(l.a, 0), 0, L);
        let b = clamp(num(l.b, L), 0, L);
        if (b < a) { const t = a; a = b; b = t; }
        const q = Math.max(0, num(l.q, 0));
        const w = dir * q;
        const len = b - a;
        const totalForce = w * len;
        return {
          index: i, type: 'udl', a: a, b: b, q: q, dir: dir,
          w: w, len: len, totalForce: totalForce,
          momentAbout0: totalForce * ((a + b) / 2)
        };
      }
      const a = clamp(num(l.a, 0), 0, L);
      const P = Math.max(0, num(l.P, 0));
      const F = dir * P;
      return {
        index: i, type: 'point', a: a, P: P, dir: dir,
        F: F, totalForce: F, momentAbout0: F * a
      };
    });
  }

  function calcFlexion(st) {
    const mat = materialOf(st);
    const sec = sectionOf(st);
    const s = Math.max(0.1, num(st.safety, 1.5));
    const L = Math.max(0.01, num(st.L, 1));
    const support = st.support === 'cantilever' ? 'cantilever' : 'simple';
    const loads = normalizeLoads(st, L);

    let totalF = 0, sumM0 = 0;
    for (let i = 0; i < loads.length; i++) {
      totalF += loads[i].totalForce;
      sumM0 += loads[i].momentAbout0;
    }

    let A = 0, B = 0, R = 0, Menc = 0;
    if (support === 'simple') {
      B = -sumM0 / L;
      A = -totalF - B;
    } else {
      R = -totalF;
      Menc = Math.abs(sumM0);
    }

    /* Échantillonnage : grille régulière + abscisses remarquables
       (appuis, positions de charges, début/fin de charge répartie)
       pour que les maxima soient exacts. */
    const BASE = 600;
    const raw = [];
    for (let i = 0; i < BASE; i++) raw.push(L * i / (BASE - 1));
    raw.push(0, L);
    for (let j = 0; j < loads.length; j++) {
      raw.push(loads[j].a);
      if (loads[j].type === 'udl') raw.push(loads[j].b);
    }
    raw.sort(function (a, b) { return a - b; });
    const xs = [];
    for (let i = 0; i < raw.length; i++) {
      const v = clamp(raw[i], 0, L);
      if (!xs.length || Math.abs(v - xs[xs.length - 1]) > 1e-9) xs.push(v);
    }
    const N = xs.length;
    const Ts = [], Ms = [];
    for (let i = 0; i < N; i++) {
      const x = xs[i];
      let T = 0, M = 0;
      if (support === 'simple') {
        T = A;
        M = A * x;
        for (let j = 0; j < loads.length; j++) {
          const l = loads[j];
          if (l.type === 'point') {
            if (x >= l.a) { T += l.F; M += l.F * (x - l.a); }
          } else if (x > l.a) {
            const x1 = Math.min(x, l.b);
            T += l.w * (x1 - l.a);
            M += l.w * (x1 - l.a) * (x - (l.a + x1) / 2);
          }
        }
      } else {
        for (let j = 0; j < loads.length; j++) {
          const l = loads[j];
          if (l.type === 'point') {
            if (x <= l.a) { T -= l.F; M += l.F * (l.a - x); }
          } else if (x < l.b) {
            const x1 = Math.max(x, l.a);
            T -= l.w * (l.b - x1);
            M += l.w * (l.b - x1) * ((x1 + l.b) / 2 - x);
          }
        }
      }
      Ts.push(T); Ms.push(M);
    }

    let iT = 0, iM = 0;
    for (let i = 1; i < N; i++) {
      if (Math.abs(Ts[i]) > Math.abs(Ts[iT])) iT = i;
      if (Math.abs(Ms[i]) > Math.abs(Ms[iM])) iM = i;
    }
    const TmaxAbs = Math.abs(Ts[iT]);
    const MmaxAbs = Math.abs(Ms[iM]);
    const sigmaMax = sec.W > 0 ? MmaxAbs * 1e6 / sec.W : 0;
    const sigmaAdm = mat.Re / s;
    const ratio = sigmaAdm > 0 ? sigmaMax / sigmaAdm : Infinity;
    const tauMax = sec.A > 0 ? (sec.shearFactor || 1) * TmaxAbs * 1000 / sec.A : 0;

    /* Flèche (bonus) — double intégration numérique de y'' = M/EI */
    let ys = null, fMax = 0, xfMax = 0;
    if (st.showDeflection !== false && sec.I > 0) {
      const EI = mat.E * 1e3 * sec.I * 1e-12;
      const curv = Ms.map(function (m) { return m / EI; });
      const slope = new Array(N).fill(0);
      const y = new Array(N).fill(0);
      for (let i = 1; i < N; i++) {
        const dx = xs[i] - xs[i - 1];
        slope[i] = slope[i - 1] + 0.5 * (curv[i] + curv[i - 1]) * dx;
        y[i] = y[i - 1] + 0.5 * (slope[i] + slope[i - 1]) * dx;
      }
      if (support === 'simple') {
        const slope0 = -y[N - 1] / L;
        for (let i = 0; i < N; i++) y[i] += slope0 * xs[i];
      }
      ys = y.map(function (v) { return v * 1000; });
      let iF = 0;
      for (let i = 1; i < N; i++) {
        if (Math.abs(ys[i]) > Math.abs(ys[iF])) iF = i;
      }
      fMax = ys[iF];
      xfMax = xs[iF];
    }

    return {
      ok: true, mat: mat, sec: sec, s: s, L: L, support: support,
      loads: loads, A: A, B: B, R: R, Menc: Menc,
      xs: xs, Ts: Ts, Ms: Ms, ys: ys,
      TmaxAbs: TmaxAbs, Tmax: Ts[iT], xTmax: xs[iT],
      MmaxAbs: MmaxAbs, Mmax: Ms[iM], xMmax: xs[iM],
      sigmaMax: sigmaMax, sigmaAdm: sigmaAdm,
      ratio: ratio, okStress: sigmaMax <= sigmaAdm + 1e-9,
      margin: (1 - ratio) * 100,
      tauMax: tauMax,
      fMax: fMax, xfMax: xfMax,
      deflectionRatio: Math.abs(fMax) / (L * 1000)
    };
  }

  RDM.calc = {
    num: num,
    clamp: clamp,
    materialOf: materialOf,
    sectionOf: sectionOf,
    tauAdmOf: tauAdmOf,
    traction: calcTraction,
    shear: calcShear,
    torsion: calcTorsion,
    flexion: calcFlexion
  };
})();
