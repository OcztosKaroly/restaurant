const DIETARY_FLAG_INIT_DATA = [
  { key: 'gluten', label: 'Glutén', type: 'sensitivity' },
  { key: 'lactose', label: 'Laktóz', type: 'sensitivity' },
  { key: 'soy', label: 'Szója', type: 'sensitivity' },
  { key: 'histamine', label: 'Hisztamin', type: 'sensitivity' },
  { key: 'egg', label: 'Tojás', type: 'allergy' },
  { key: 'fish', label: 'Hal', type: 'allergy' },
  { key: 'shellfish', label: 'Rákfélék', type: 'allergy' },
  { key: 'peanut', label: 'Földimogyoró', type: 'allergy' },
  { key: 'nuts', label: 'Diófélék', type: 'allergy' },
  { key: 'sesame', label: 'Szezám', type: 'allergy' },
];

module.exports = {
  DIETARY_FLAG_INIT_DATA,
};
