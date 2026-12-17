import { calculate, decimal, positive, substances } from './dose.mjs';

const byId = id => document.getElementById(id);
const storageKey = 'kids-dose.calculator.v1';
const editor = byId('editor');
const drugForm = byId('drug-form');
const deleteDialog = byId('delete-dialog');
const medicine = byId('medicine');
const substance = byId('substance');
const weight = byId('weight');
const rate = byId('rate');
const number = new Intl.NumberFormat('ru', { maximumSignificantDigits: 12 });

function load() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(storageKey));
  } catch {
    saved = null;
  }

  const medicines = Array.isArray(saved?.medicines) ? saved.medicines.filter(drug =>
    drug && typeof drug.id === 'string' && typeof drug.name === 'string'
    && Object.hasOwn(substances, drug.substance) && positive(drug.concentration),
  ) : [];
  const rates = Object.fromEntries(Object.entries(substances).map(([id, info]) => {
    const savedRate = saved?.rates?.[id];
    return [id, positive(savedRate) ? savedRate : info.mgPerKg];
  }));
  return {
    medicines, rates,
    weight: positive(saved?.weight) ? saved.weight : null,
    selected: medicines.some(drug => drug.id === saved?.selected) ? saved.selected : medicines[0]?.id,
  };
}

const state = load();
weight.value = state.weight === null ? '' : String(state.weight).replace('.', ',');
substance.add(new Option('Выберите вещество', ''));
for (const [id, info] of Object.entries(substances)) substance.add(new Option(info.name, id));

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    byId('storage-error').hidden = true;
  } catch {
    byId('storage-error').hidden = false;
  }
}

function selectedMedicine() {
  return state.medicines.find(drug => drug.id === state.selected);
}

function showEditor(focus = false) {
  byId('calculator').hidden = true;
  byId('cancel').hidden = state.medicines.length === 0;
  byId('editor-error').hidden = true;
  drugForm.reset();
  editor.hidden = false;
  if (focus) byId('name').focus();
}

function showCalculator(focus) {
  editor.hidden = true;
  byId('calculator').hidden = false;
  medicine.replaceChildren(...state.medicines.map(drug =>
    new Option(`${drug.name} · ${number.format(drug.concentration)} мг/мл`, drug.id),
  ));
  medicine.value = state.selected;
  selectMedicine();
  if (focus) focus.focus();
}

function selectMedicine() {
  const drug = selectedMedicine();
  byId('rate-label').textContent = substances[drug.substance].name;
  rate.value = String(state.rates[drug.substance]).replace('.', ',');
  render();
}

function showInputError(input, errorId, invalid) {
  input.setAttribute('aria-invalid', String(invalid));
  byId(errorId).hidden = !invalid;
}

function render() {
  const massKg = decimal(weight.value);
  const mgPerKg = decimal(rate.value);
  showInputError(weight, 'weight-error', weight.value.trim() !== '' && !positive(massKg));
  showInputError(rate, 'rate-error', !positive(mgPerKg));
  const dose = calculate(massKg, mgPerKg, selectedMedicine()?.concentration);
  byId('result').hidden = !dose;
  if (!dose) return;

  const prefix = dose.ml === dose.exactMl ? '' : '≈ ';
  byId('volume').textContent = dose.ml === 0 ? '< 0,1 мл' : `${prefix}${number.format(dose.ml)} мл`;
  byId('mass').textContent = `${number.format(dose.mg)} мг`;
}

weight.addEventListener('input', () => {
  const value = decimal(weight.value);
  if (positive(value) || weight.value.trim() === '') {
    state.weight = positive(value) ? value : null;
    persist();
  }
  render();
});
rate.addEventListener('input', () => {
  const value = decimal(rate.value);
  if (positive(value)) {
    state.rates[selectedMedicine().substance] = value;
    persist();
  }
  render();
});
medicine.addEventListener('change', () => {
  state.selected = medicine.value;
  persist();
  selectMedicine();
});

byId('add').addEventListener('click', () => showEditor(true));
byId('cancel').addEventListener('click', () => showCalculator(byId('add')));
drugForm.addEventListener('submit', event => {
  event.preventDefault();
  const name = byId('name').value.trim();
  const concentration = decimal(byId('concentration').value);
  if (!name || !positive(concentration) || !Object.hasOwn(substances, substance.value)) {
    byId('editor-error').textContent = 'Укажите название, вещество и концентрацию больше нуля.';
    byId('editor-error').hidden = false;
    return;
  }
  const id = crypto.randomUUID();
  state.medicines.push({ id, name, substance: substance.value, concentration });
  state.selected = id;
  persist();
  showCalculator(positive(state.weight) ? medicine : weight);
});

byId('remove').addEventListener('click', () => {
  byId('delete-name').textContent = selectedMedicine().name;
  deleteDialog.showModal();
});
byId('confirm-delete').addEventListener('click', () => {
  const index = state.medicines.findIndex(drug => drug.id === state.selected);
  state.medicines.splice(index, 1);
  state.selected = state.medicines[Math.min(index, state.medicines.length - 1)]?.id;
  persist();
  deleteDialog.close();
  if (state.medicines.length) showCalculator(medicine);
  else showEditor(true);
});

const install = byId('install');
let installPrompt;
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  installPrompt = event;
  install.hidden = false;
});
install.addEventListener('click', async () => {
  if (!installPrompt) return;
  const prompt = installPrompt;
  installPrompt = null;
  install.hidden = true;
  await prompt.prompt();
});
window.addEventListener('appinstalled', () => { install.hidden = true; });

if (state.medicines.length) showCalculator();
else showEditor();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.error(error));
}
