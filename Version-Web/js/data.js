/* RDM STM by M. Lemsyeh — données matériaux, profilés, sections */
(function () {
  const RDM = (window.RDM = window.RDM || {});

  const materials = {
    S235: {
      label: 'Acier S235',
      E: 210000,
      G: 81000,
      Re: 235,
      rho: 7850,
      note: 'Acier de construction courant'
    },
    S355: {
      label: 'Acier S355',
      E: 210000,
      G: 81000,
      Re: 355,
      rho: 7850,
      note: 'Acier à haute limite élastique'
    },
    AL6060: {
      label: 'Aluminium 6060-T6',
      E: 69500,
      G: 26000,
      Re: 150,
      rho: 2700,
      note: 'Profilés et châssis légers'
    },
    CU: {
      label: 'Cuivre',
      E: 110000,
      G: 42000,
      Re: 70,
      rho: 8900,
      note: 'Conducteurs, pièces électriques'
    },
    BOIS: {
      label: 'Bois résineux',
      E: 11000,
      G: 700,
      Re: 20,
      rho: 600,
      note: 'Bois de structure (valeurs indicatives)'
    },
    CUSTOM: {
      label: 'Personnalisé…',
      E: 210000,
      G: 81000,
      Re: 235,
      rho: 7850,
      note: 'Saisie libre des caractéristiques'
    }
  };

  /* Profilés IPE — dimensions en mm, A en mm², I en mm⁴, W en mm³ */
  const ipe = [
    { name: 'IPE 80',  h: 80,  b: 46,  A: 764,   I: 801000,    W: 20030 },
    { name: 'IPE 100', h: 100, b: 55,  A: 1030,  I: 1710000,   W: 34200 },
    { name: 'IPE 120', h: 120, b: 64,  A: 1320,  I: 3180000,   W: 53000 },
    { name: 'IPE 140', h: 140, b: 73,  A: 1640,  I: 5410000,   W: 77300 },
    { name: 'IPE 160', h: 160, b: 82,  A: 2010,  I: 8690000,   W: 109000 },
    { name: 'IPE 180', h: 180, b: 91,  A: 2390,  I: 13170000,  W: 146000 },
    { name: 'IPE 200', h: 200, b: 100, A: 2850,  I: 19430000,  W: 194000 },
    { name: 'IPE 220', h: 220, b: 110, A: 3340,  I: 27720000,  W: 252000 },
    { name: 'IPE 240', h: 240, b: 120, A: 3910,  I: 38920000,  W: 324000 },
    { name: 'IPE 270', h: 270, b: 135, A: 4590,  I: 57900000,  W: 429000 },
    { name: 'IPE 300', h: 300, b: 150, A: 5380,  I: 83560000,  W: 557000 },
    { name: 'IPE 330', h: 330, b: 160, A: 6260,  I: 117700000, W: 713000 },
    { name: 'IPE 360', h: 360, b: 170, A: 7270,  I: 162700000, W: 904000 },
    { name: 'IPE 400', h: 400, b: 180, A: 8450,  I: 231300000, W: 1160000 }
  ];

  const sectionDefaults = {
    rect: { b: 60, h: 100 },
    square: { a: 50 },
    circle: { d: 40 },
    tube: { D: 60, d: 50 },
    ipe: { profile: 'IPE 200' }
  };

  RDM.data = {
    materials,
    ipe,
    sectionDefaults,
    sectionLabels: {
      rect: 'Rectangle',
      square: 'Carré',
      circle: 'Cercle plein',
      tube: 'Tube circulaire',
      ipe: 'Profil IPE'
    },
    sectionOptions: [
      { value: 'rect', label: 'Rectangle' },
      { value: 'square', label: 'Carré' },
      { value: 'circle', label: 'Cercle plein' },
      { value: 'tube', label: 'Tube circulaire' },
      { value: 'ipe', label: 'Profil IPE' }
    ],
    materialOptions: Object.keys(materials).map(function (value) {
      return { value: value, label: materials[value].label };
    }),
    torsionSections: [
      { value: 'circle', label: 'Cercle plein' },
      { value: 'tube', label: 'Tube circulaire' }
    ]
  };
})();
