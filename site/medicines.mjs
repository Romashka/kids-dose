const queensland = 'https://www.childrens.health.qld.gov.au/for-health-professionals/queensland-paediatric-emergency-care-qpec/queensland-paediatric-clinical-guidelines/febrile-illness';
const ibuprofenReference = {
  minMgKg: 5, maxMgKg: 10, maxDailyMgKg: 30, maxSingleMg: 400,
  minHours: 6, maxHours: 8, maxDoses: 3,
  sources: [
    'https://iris.who.int/bitstream/handle/10665/44511/9789241501026_eng.pdf#page=109',
    queensland,
  ],
};
const paracetamolReference = {
  minMgKg: 10, maxMgKg: 15, maxDailyMgKg: 60, maxSingleMg: 1000,
  minHours: 4, maxHours: 6, maxDoses: 4,
  sources: [
    'https://iris.who.int/bitstream/handle/10665/355798/WHO-MPX-Clinical_and_IPC-2022.1-eng.pdf?sequence=1#page=65',
    queensland,
  ],
};

// Each leaflet row has inclusive weight bounds, single and daily amounts in mg,
// the maximum count in 24 h, the age printed on that row, and any extra limit.
const panadolBands = [
  [6, 8, 96, 384, 4, '3–6 мес.'],
  [8, 10, 120, 480, 4, '6–12 мес.'],
  [10, 13, 168, 672, 4, '1–2 года'],
  [13, 15, 216, 864, 4, '2–3 года'],
  [15, 21, 240, 960, 4, '3–6 лет'],
  [21, 29, 336, 1344, 4, '6–9 лет'],
  [29, 42, 480, 1920, 4, '9–12 лет'],
];

export const medicines = [
  {
    ...ibuprofenReference,
    id: 'nurofen', group: 'Ибупрофен', name: 'Нурофен для детей', form: 'суспензия',
    mg: 100, ml: 5, ages: '3 мес. – 12 лет',
    leaflet: 'https://www.nurofen.ru/pdf/instruction/IMP_Nurofen_dlya_detey_suspenziya.pdf',
    bands: [
      [5, 7.6, 50, 150, 3, '3–6 мес.'],
      [7.7, 9, 50, 200, 4, '6–12 мес.'],
      [10, 16, 100, 300, 3, '1–3 года'],
      [17, 20, 150, 450, 3, '4–6 лет'],
      [21, 30, 200, 600, 3, '7–9 лет'],
      [31, 40, 300, 900, 3, '10–12 лет'],
    ],
  },
  {
    ...ibuprofenReference,
    id: 'ibufen-d', group: 'Ибупрофен', name: 'Ибуфен Д', form: 'суспензия',
    mg: 100, ml: 5, ages: '3 мес. – 12 лет',
    leaflet: 'https://gkpd.by/instrukcii/ibufen-d-suspenziya-1682.html',
    bands: [
      [5, 7.6, 50, 150, 3, '3–6 мес.', 'До 6 месяцев — только после консультации врача.'],
      [7.7, 9, 50, 200, 4, '6–12 мес.'],
      [10, 15, 100, 300, 3, '1–3 года'],
      [16, 20, 150, 450, 3, '4–6 лет'],
      [21, 29, 200, 600, 3, '7–9 лет'],
      [30, 40, 300, 900, 3, '10–12 лет'],
    ],
  },
  {
    ...ibuprofenReference,
    id: 'ibufen-forte', group: 'Ибупрофен', name: 'Ибуфен Форте', form: 'суспензия',
    mg: 200, ml: 5, ages: '1–12 лет',
    leaflet: 'https://gkpd.by/instrukcii/ibufen-forte-suspenziya-1685.html',
    bands: [
      [10, 12, 100, 300, 3, '1–2 года'],
      [13, 19, 100, 400, 4, '3–5 лет'],
      [20, 29, 200, 600, 3, '6–9 лет'],
      [30, 39, 200, 800, 4, '10–12 лет'],
    ],
  },
  {
    ...paracetamolReference,
    id: 'panadol', group: 'Парацетамол', name: 'Панадол Детский', form: 'суспензия',
    mg: 120, ml: 5, ages: '3 мес. – 12 лет',
    leaflet: 'https://gkpd.by/instrukcii/panadol-detskiy-tabletki-3352.html',
    bands: panadolBands,
  },
  {
    ...paracetamolReference,
    id: 'tatparacetamol', group: 'Парацетамол', name: 'Парацетамол', form: 'раствор',
    mg: 24, ml: 1, ages: '3 мес. – 12 лет',
    leaflet: 'https://medi.ru/instrukciya/paratsetamol_22168/',
    bands: panadolBands,
  },
];
