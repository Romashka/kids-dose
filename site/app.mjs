import { calculate, decimal, validCustom } from './dose.mjs';
import { medicines } from './medicines.mjs';

const byId = id => document.getElementById(id);
const storageKey = 'kids-dose.custom.v1';
const weight = byId('weight');
const medicine = byId('medicine');
const formulation = byId('formulation');
const editor = byId('editor');
const drugForm = byId('drug-form');
const deleteDialog = byId('delete-dialog');
const customGroup = 'Свой препарат';
const number = new Intl.NumberFormat('ru', { maximumSignificantDigits: 10 });
const format = value => number.format(value);
const range = (min, max) => min === max ? format(min) : `${format(min)}–${format(max)}`;
const amount = (ml, mg) => `${format(ml)} мл · ${format(mg)} мг`;

function readCustom() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(stored)) {
      return stored.filter(drug => validCustom(drug) && typeof drug.id === 'string' && drug.id.startsWith('custom-'));
    }
  } catch {
    // Keep the built-in calculator available when storage is disabled.
  }
  return [];
}

let custom = readCustom();
let active;
let editingId;

function updateOptions(group = medicine.value, selected) {
  const customOption = [...medicine.options].find(option => option.value === customGroup);
  if (custom.length && !customOption) medicine.add(new Option(customGroup));
  if (!custom.length && customOption) customOption.remove();
  medicine.value = group;
  const entries = group === customGroup ? custom : medicines.filter(drug => drug.group === group);
  formulation.replaceChildren(...entries.map(drug => {
    const strength = `${format(drug.mg)} мг / ${format(drug.ml)} мл`;
    return new Option(`${strength} · ${drug.name}`, drug.id);
  }));
  if (selected) formulation.value = selected;
  selectForm();
}

function selectForm() {
  active = [...medicines, ...custom].find(drug => drug.id === formulation.value);
  byId('manage').hidden = Boolean(active.leaflet);
  byId('form-summary').hidden = !active.leaflet;
  byId('form-name').textContent = active.form ? active.form[0].toUpperCase() + active.form.slice(1) : '';
  byId('leaflet-button').setAttribute('aria-label', `Инструкция. ${active.name}`);
  byId('form-age').textContent = active.ages ?? '';
  byId('formulation-label').textContent = active.leaflet ? 'Форма и концентрация' : 'Название и концентрация';
  renderDose();
}

function renderDose() {
  const raw = weight.value.trim();
  const kg = decimal(raw);
  const invalid = raw !== '' && !(kg > 0);
  byId('weight-error').hidden = !invalid;
  weight.setAttribute('aria-invalid', String(invalid));
  const result = calculate(kg, active);
  const warnings = [];
  if (result?.outsideWeight) {
    warnings.push(`Вес вне диапазона инструкции (${range(result.weightMin, result.weightMax)} кг, возраст ${active.ages}).`);
  } else if (result && active.bands && !result.leaflet) {
    warnings.push('Этот вес между строками таблицы инструкции. Сверьте дозу с врачом.');
  }
  if (result?.capExceeded) {
    const cap = active.leaflet ? 'Предел разовой дозы для взрослых' : 'Заданный предел разовой дозы';
    warnings.push(`Расчёт превышает предел. ${cap} — ${format(active.maxSingleMg)} мг.`);
  }
  if (result?.incompatible) warnings.push('Разовый предел ниже минимальной дозы по весу.');
  if (result?.leaflet?.restriction) warnings.push(result.leaflet.restriction);
  byId('warning').textContent = warnings.join(' ');
  byId('warning').hidden = warnings.length === 0;
  byId('result').hidden = !result || result.outsideWeight || result.incompatible || Boolean(result.leaflet?.restriction);
  if (byId('result').hidden) return;

  byId('norm').textContent = `${range(active.minMgKg, active.maxMgKg)} мг/кг`;
  const exact = range(result.minMl, result.maxMl);
  byId('volume').textContent = `${result.rounded ? range(...result.rounded) : exact} мл`;
  byId('mass').textContent = `${range(result.minMg, result.maxMg)} мг · расчёт ${exact} мл`;
  byId('volume').title = result.rounded ? 'Округление внутрь диапазона до шага 0,5 мл' : 'Расчётный объём';
  byId('dose-title').textContent = active.leaflet ? 'Разовая доза по весу' : 'Разовая доза';
  byId('interval').textContent = `${range(active.minHours, active.maxHours)} ч`;
  byId('max-doses').textContent = `до ${format(result.maxDoses)}`;
  byId('max-daily').textContent = amount(result.dailyMl, result.dailyMg);
  byId('label-result').hidden = !result.leaflet;
  if (result.leaflet) {
    const { singleMl, singleMg, dailyMl, dailyMg, count, age } = result.leaflet;
    byId('label-heading').textContent = `Дозы по инструкции · ${age}`;
    byId('label-dose').textContent = amount(singleMl, singleMg);
    byId('label-daily').textContent = `${amount(dailyMl, dailyMg)} · до ${count} пр.`;
  }
}

function openEditor(drug) {
  editingId = drug?.id;
  drugForm.reset();
  byId('editor-error').hidden = true;
  byId('editor-title').textContent = editingId ? 'Редактировать препарат' : 'Свой препарат';
  if (drug) {
    for (const input of drugForm.querySelectorAll('input')) input.value = drug[input.name];
  }
  editor.showModal();
}

function saveCustom(entries, errorId) {
  const error = byId(errorId);
  try {
    localStorage.setItem(storageKey, JSON.stringify(entries));
  } catch {
    error.textContent = 'Хранилище браузера недоступно.';
    error.hidden = false;
    return false;
  }
  custom = entries;
  return true;
}

weight.addEventListener('input', renderDose);
medicine.addEventListener('change', () => updateOptions());
formulation.addEventListener('change', selectForm);
byId('leaflet-button').addEventListener('click', () => {
  byId('source-name').textContent = active.name;
  byId('source-link').href = active.leaflet;
  byId('source-dialog').showModal();
});
byId('add').addEventListener('click', () => openEditor());
byId('edit').addEventListener('click', () => openEditor(active));
byId('close-editor').addEventListener('click', () => editor.close());
drugForm.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(drugForm);
  const name = data.get('name').trim();
  data.delete('name');
  const fields = Object.fromEntries([...data].map(([key, value]) => [key, decimal(value)]));
  const drug = { ...fields, name, id: editingId ?? `custom-${crypto.randomUUID()}` };
  if (!validCustom(drug)) {
    const error = byId('editor-error');
    error.textContent = 'Введите положительные значения. Проверьте порядок границ, суточный предел, интервал до 24 ч и целое число приёмов (1–24).';
    error.hidden = false;
    return;
  }
  const entries = editingId ? custom.map(entry => entry.id === editingId ? drug : entry) : [...custom, drug];
  if (!saveCustom(entries, 'editor-error')) return;
  editor.close();
  updateOptions(customGroup, drug.id);
  formulation.focus();
});

byId('remove').addEventListener('click', () => {
  byId('delete-name').textContent = active.name;
  byId('delete-error').hidden = true;
  deleteDialog.showModal();
});
byId('confirm-delete').addEventListener('click', () => {
  if (!saveCustom(custom.filter(drug => drug.id !== active.id), 'delete-error')) return;
  deleteDialog.close();
  updateOptions(custom.length ? customGroup : medicine.options[0].value);
  formulation.focus();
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

updateOptions();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.error(error));
}
