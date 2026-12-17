import { calculate, decimal, positive, substances } from './dose.mjs';
import { hasShortInterval, hour, intakesInLastDay, lastIntake, minute, nextIntakeTime, totalMg } from './intake.mjs';

const byId = id => document.getElementById(id);
const storageKey = 'kids-dose.calculator.v1';
const intakeKey = 'kids-dose.intakes.v1';
const editor = byId('editor');
const drugForm = byId('drug-form');
const deleteDialog = byId('delete-dialog');
const medicine = byId('medicine');
const substance = byId('substance');
const weight = byId('weight');
const rate = byId('rate');
const interval = byId('interval');
const timeDialog = byId('time-dialog');
const timeInput = byId('intake-time');
const editTime = byId('edit-time');
const record = byId('record');
const toggleHistory = byId('toggle-history');
const intakeList = byId('intake-list');
const number = new Intl.NumberFormat('ru', { maximumSignificantDigits: 12 });
const clock = new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' });
const calendar = new Intl.DateTimeFormat('ru', { dateStyle: 'short' });
const substanceIds = Object.keys(substances);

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
  const intervals = Object.fromEntries(substanceIds.map(id => {
    const savedInterval = saved?.intervals?.[id];
    return [id, positive(savedInterval) ? savedInterval : substances[id].intervalHours];
  }));
  return {
    medicines, rates, intervals,
    weight: positive(saved?.weight) ? saved.weight : null,
    selected: medicines.some(drug => drug.id === saved?.selected) ? saved.selected : medicines[0]?.id,
  };
}

function loadIntakes() {
  try {
    const saved = JSON.parse(localStorage.getItem(intakeKey));
    if (Array.isArray(saved)) {
      return saved.filter(entry => entry && typeof entry.id === 'string'
        && typeof entry.name === 'string' && Object.hasOwn(substances, entry.substance)
        && Number.isFinite(new Date(entry.time).getTime()) && Number.isInteger(entry.time)
        && positive(entry.ml) && positive(entry.mg));
    }
  } catch {
    return [];
  }
  return [];
}

const state = load();
let entries = loadIntakes();
let selectedTime = null;
let showAll = false;
let visibleEntries = [];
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

function saveIntakes(updated) {
  try {
    localStorage.setItem(intakeKey, JSON.stringify(updated));
    entries = updated;
    byId('storage-error').hidden = true;
    return true;
  } catch {
    byId('storage-error').hidden = false;
    return false;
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
  interval.value = String(state.intervals[drug.substance]).replace('.', ',');
  selectedTime = null;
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
  showInputError(interval, 'interval-error', !positive(decimal(interval.value)));
  const dose = calculate(massKg, mgPerKg, selectedMedicine()?.concentration);
  byId('result').hidden = !dose;
  if (!dose) return;

  const prefix = dose.ml === dose.exactMl ? '' : '≈ ';
  byId('volume').textContent = dose.ml === 0 ? '< 0,1 мл' : `${prefix}${number.format(dose.ml)} мл`;
  byId('mass').textContent = `${number.format(dose.mg)} мг`;
  renderIntakeStatus();
}

function formatTime(time, now) {
  const date = calendar.format(time);
  return date === calendar.format(now) ? clock.format(time) : `${date}, ${clock.format(time)}`;
}

function elapsed(time, now) {
  const hours = Math.floor((now - time) / hour);
  if (hours) return `${hours} ч назад`;
  const minutes = Math.floor((now - time) / minute);
  return minutes ? `${minutes} мин назад` : 'только что';
}

function renderIntakeStatus(now = Date.now()) {
  const drug = selectedMedicine();
  if (!drug || byId('result').hidden) return;
  byId('intake-status').replaceChildren(...substanceIds.map(id => {
    const line = document.createElement('li');
    const last = lastIntake(entries, id, now);
    const name = substances[id].name;
    if (!last) {
      line.textContent = `${name} — нет записей`;
      return line;
    }
    const next = nextIntakeTime(last.time, state.intervals[id]);
    line.textContent = `${name} — ${formatTime(last.time, now)}, ${elapsed(last.time, now)}`;
    const nextLine = document.createElement('span');
    const shownNext = Math.ceil(next / minute) * minute;
    nextLine.textContent = `следующий не раньше ${formatTime(shownNext, now)}`;
    line.append(nextLine);
    return line;
  }));
  editTime.textContent = selectedTime === null ? 'Сейчас' : formatTime(selectedTime, now);
  editTime.setAttribute('aria-label', `Изменить время приёма (${editTime.textContent})`);
  const time = selectedTime ?? now;
  const warning = hasShortInterval(entries, drug.substance, time, state.intervals[drug.substance]);
  record.disabled = !positive(decimal(interval.value)) || time > now;
  record.classList.toggle('warning', warning);
  record.textContent = warning ? '⚠ Дали' : 'Дали';
}

function renderHistory(now = Date.now()) {
  const recent = intakesInLastDay(entries, now);
  byId('history').hidden = entries.length === 0;
  toggleHistory.hidden = !entries.some(entry => entry.time <= now - 24 * hour);
  if (toggleHistory.hidden) showAll = false;
  toggleHistory.textContent = showAll ? 'За 24 ч' : 'Показать всё';
  byId('history-totals').textContent = `За 24 ч · ${substanceIds.map(id =>
    `${substances[id].name} ${number.format(totalMg(recent, id))} мг`,
  ).join(' · ')}`;
  const rows = [...(showAll ? entries : recent)].sort((a, b) => b.time - a.time);
  if (rows.length === visibleEntries.length && rows.every((entry, index) => entry === visibleEntries[index])) return;
  visibleEntries = rows;
  intakeList.replaceChildren(...rows.map(entry => {
    const row = document.createElement('li');
    const details = document.createElement('div');
    const time = document.createElement('time');
    time.dateTime = new Date(entry.time).toISOString();
    time.textContent = `${calendar.format(entry.time)}, ${clock.format(entry.time)}`;
    const name = document.createElement('strong');
    name.textContent = entry.name;
    const amounts = document.createElement('span');
    amounts.textContent = `${substances[entry.substance].name} · ${number.format(entry.ml)} мл · ${number.format(entry.mg)} мг`;
    details.append(time, name, amounts);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'icon-button';
    remove.textContent = '×';
    remove.title = `Удалить запись: ${entry.name}, ${time.textContent}`;
    remove.setAttribute('aria-label', remove.title);
    remove.addEventListener('click', () => {
      if (!saveIntakes(loadIntakes().filter(intake => intake.id !== entry.id))) return;
      const index = Array.prototype.indexOf.call(intakeList.children, row);
      renderHistory();
      renderIntakeStatus();
      const next = intakeList.children[Math.min(index, intakeList.children.length - 1)];
      const focus = next?.querySelector('button') ?? (toggleHistory.hidden ? record : toggleHistory);
      focus.focus();
    });
    row.append(details, remove);
    return row;
  }));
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
interval.addEventListener('input', () => {
  const value = decimal(interval.value);
  if (positive(value)) {
    state.intervals[selectedMedicine().substance] = value;
    persist();
  }
  render();
});
medicine.addEventListener('change', () => {
  state.selected = medicine.value;
  persist();
  selectMedicine();
});

editTime.addEventListener('click', () => {
  const now = new Date();
  const localValue = date => new Date(date.getTime() - date.getTimezoneOffset() * minute).toISOString().slice(0, 16);
  timeInput.max = localValue(now);
  timeInput.value = localValue(selectedTime === null ? now : new Date(selectedTime));
  showInputError(timeInput, 'time-error', false);
  timeDialog.showModal();
});
byId('reset-time').addEventListener('click', () => {
  selectedTime = null;
  timeDialog.close();
  renderIntakeStatus();
});
byId('time-form').addEventListener('submit', event => {
  if (event.submitter?.id === 'cancel-time') return;
  event.preventDefault();
  const time = new Date(timeInput.value).getTime();
  const invalid = !Number.isFinite(time) || time > Date.now();
  showInputError(timeInput, 'time-error', invalid);
  if (invalid) return;
  selectedTime = time;
  timeDialog.close();
  renderIntakeStatus();
});
record.addEventListener('click', () => {
  const drug = selectedMedicine();
  const dose = calculate(decimal(weight.value), decimal(rate.value), drug.concentration);
  const hours = decimal(interval.value);
  const now = Date.now();
  const time = selectedTime ?? now;
  if (!dose || !positive(hours) || time > now) return;
  entries = loadIntakes();
  if (hasShortInterval(entries, drug.substance, time, hours)
    && !window.confirm(`${substances[drug.substance].name}: интервал меньше ${number.format(hours)} ч. Записать приём?`)) return;

  // Use the measurable volume shown in the result and its corresponding mass.
  const ml = dose.ml || dose.exactMl;
  const mg = Number((ml * drug.concentration).toPrecision(15));
  const entry = { id: crypto.randomUUID(), time, name: drug.name, substance: drug.substance, ml, mg };
  if (!saveIntakes([...loadIntakes(), entry])) return;
  selectedTime = null;
  renderHistory(now);
  renderIntakeStatus(now);
});
toggleHistory.addEventListener('click', () => {
  showAll = !showAll;
  renderHistory();
});
window.addEventListener('storage', event => {
  if (event.key !== intakeKey && event.key !== null) return;
  entries = loadIntakes();
  renderHistory();
  renderIntakeStatus();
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
renderHistory();
setInterval(() => {
  renderHistory();
  renderIntakeStatus();
}, 15_000);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => console.error(error));
}
