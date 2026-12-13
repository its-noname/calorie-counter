const selectEl = document.getElementById("product-select");
const gramsEl = document.getElementById("grams-input");
const normEl = document.getElementById("norm-input");
const entriesEl = document.getElementById("entries-list");
const totalTextEl = document.getElementById("total-text");
const remainingTextEl = document.getElementById("remaining-text");

let searchInputEl = null;
let mealSelectEl = null;
let unitSelectEl = null;          // «Единица»: "g" | "pcs"

// --- Свой продукт (отдельный ключ, PRODUCTS не трогает) ---
const CUSTOM_KEY = "calorie-counter-custom";

function loadCustomProducts() {
  const raw = localStorage.getItem(CUSTOM_KEY);
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}
function saveCustomProducts() { localStorage.setItem(CUSTOM_KEY, JSON.stringify(customProducts)); }
let customProducts = loadCustomProducts();

function allProducts() { return PRODUCTS.concat(customProducts); }

function findProduct(productId) {
  if (typeof productId === "string" && productId.startsWith("custom:")) {
    return customProducts.find((p) => p.id === productId) || null;
  }
  return PRODUCTS.find((p) => p.id === productId) || null;
}

function fillProductSelect() {
  const source = searchInputEl ? filteredProducts() : allProducts();
  source.forEach((product) => {
    const option = document.createElement("option");
    option.value = product.id;
    option.textContent = product[currentLang];
    selectEl.appendChild(option);
  });
}

// --- Единица (шт/г): один источник калорий/БЖУ от unit ---
function unitValue(entry) {
  const product = findProduct(entry.productId);
  if (!product) return null;
  if (entry.unit === "pcs") {
    const pcs = product.perPcs;
    if (!pcs) return null;
    return {
      calories: Math.round(Number(entry.grams) * pcs.calories),
      protein: Math.round(Number(entry.grams) * pcs.protein * 10) / 10,
      fat: Math.round(Number(entry.grams) * pcs.fat * 10) / 10,
      carbs: Math.round(Number(entry.grams) * pcs.carbs * 10) / 10
    };
  }
  return {
    calories: Math.round((Number(entry.grams) / 100) * product.caloriesPer100),
    protein: Math.round((Number(entry.grams) / 100) * product.proteinPer100 * 10) / 10,
    fat: Math.round((Number(entry.grams) / 100) * product.fatPer100 * 10) / 10,
    carbs: Math.round((Number(entry.grams) / 100) * product.carbsPer100 * 10) / 10
  };
}

function fillUnitSelect() {
  if (!unitSelectEl) return;
  const productId = selectEl.value ? (selectEl.value.startsWith("custom:") ? selectEl.value : Number(selectEl.value)) : null;
  const product = productId ? findProduct(productId) : null;
  const pcsEnabled = product && product.perPcs != null;
  unitSelectEl.innerHTML = "";
  ["g", "pcs"].forEach((u) => {
    const opt = document.createElement("option");
    opt.value = u;
    opt.textContent = t(u === "g" ? "unitGrams" : "unitPcs");
    if (u === "pcs" && !pcsEnabled) opt.disabled = true;
    unitSelectEl.appendChild(opt);
  });
  if (unitSelectEl.value === "pcs" && !pcsEnabled) unitSelectEl.value = "g";
}

// --- Приёмы пищи ---
const MEALS = ["breakfast", "lunch", "dinner", "snack"];

function fillMealSelect() {
  if (!mealSelectEl) return;
  mealSelectEl.innerHTML = "";
  MEALS.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m;
    opt.textContent = t("meal" + m.charAt(0).toUpperCase() + m.slice(1));
    mealSelectEl.appendChild(opt);
  });
}

// --- Записи дня ---
const STORAGE_KEY = "calorie-counter-entries";

function loadEntries() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}
function saveEntries() { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); }

let entries = loadEntries();

// --- Норма не сбрасывается (ключ отдельный, не -entries) ---
const NORM_KEY = "calorie-counter-norm";
function loadNorm() { const raw = localStorage.getItem(NORM_KEY); if (!raw) return ""; try { return String(Number(raw)); } catch { return ""; } }
function saveNorm() { const v = normEl.value.trim(); if (v === "" || Number(v) <= 0) { localStorage.removeItem(NORM_KEY); return; } localStorage.setItem(NORM_KEY, v); }

// --- ИСТОРИЯ (фикс «пропадает при F5»: 1 todayKey локальная, 2 loadHistory ДО render, 3 saveHistory ПОСЛЕ merged) ---
const HISTORY_KEY = "calorie-counter-history";
const CONGRAT_KEY = "calorie-counter-congrat-shown";

function todayKey() {
  return new Date().toLocaleDateString("sv-SE");   // локальная дата, без UTC-скачка toISOString в 23:50
}

function loadHistory() {
  const raw = localStorage.getItem(HISTORY_KEY);
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}
function saveHistory() { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); }

// ДО первого render()/renderHistory() — не «let history = {}» + loadHistory() внутри newDay (иначе F5 → история {} → «пусто»)
let history = loadHistory();

let viewingDate = null;

function newDay() {
  if (entries.length === 0) { render(); return; }
  const key = todayKey();
  history[key] = (history[key] || []).concat(entries.map((e) => ({ ...e, date: key })));   // слияние, не замена
  entries = [];
  saveEntries();          // [] в -entries
  saveHistory();          // ПОСЛЕ merged — не до (иначе пишется history БЕЗ новой даты → F5 пусто = твоя жалоба)
  viewingDate = null;
  renderHistory();
  render();
}

function viewHistoryDay(date) {
  viewingDate = date;
  entries = (history[date] || []).map((e) => ({ ...e }));   // копия — случайное «Добавить» не пишет в историю
  renderHistory();
  render();
}

function backToToday() {
  viewingDate = null;
  entries = loadEntries();   // живые записи (не то, что было в просмотре)
  renderHistory();
  render();
}

function deleteHistoryDay(date) {
  if (!window.confirm(t("historyDeleteConfirm"))) return;
  if (!history[date]) return;
  const wasViewing = viewingDate === date;
  delete history[date];
  saveHistory();             // после delete — иначе F5 вернёт день (тот же порядок, что в newDay)
  if (wasViewing) backToToday(); else renderHistory();
}

function maybeCongrat() {
  const shown = localStorage.getItem(CONGRAT_KEY);
  if (shown === "1") return;
  const dates = Object.keys(history).sort();
  if (dates.length === 0) return;
  const firstDay = dates[0];
  const daysPassed = Math.floor((Date.now() - new Date(firstDay + "T00:00:00").getTime()) / 86400000);
  if (daysPassed < 30) return;
  localStorage.setItem(CONGRAT_KEY, "1");
  const box = document.getElementById("congrat-box");
  if (!box) return;
  const totalAll = Object.values(history).flat().reduce((s, e) => {
    const p = findProduct(e.productId);
    return s + (p ? (Number(e.grams) / 100) * p.caloriesPer100 : 0);
  }, 0);
  box.style.display = "block";
  document.getElementById("congrat-title").textContent = t("congratsTitle");
  document.getElementById("congrat-text").textContent = t("congratsText", { total: Math.round(totalAll), days: daysPassed }) + " " + t("congratsDays");
}

// --- Расчёты (всё от unitValue — один источник; не «формула в итог + формула в строке») ---
function totalCalories() {
  let sum = 0;
  entries.forEach((entry) => { const v = unitValue(entry); if (v) sum += v.calories; });
  return Math.round(sum);
}
function totalCaloriesByMeal(meal) {
  let sum = 0;
  entries.forEach((entry) => { if (entry.meal !== meal) return; const v = unitValue(entry); if (v) sum += v.calories; });
  return Math.round(sum);
}
function totalMacros() {
  let protein = 0, fat = 0, carbs = 0;
  entries.forEach((entry) => { const v = unitValue(entry); if (v) { protein += v.protein; fat += v.fat; carbs += v.carbs; } });
  return { protein: Math.round(protein), fat: Math.round(fat), carbs: Math.round(carbs) };
}
function progressFraction() { const norm = Number(normEl.value); if (!normEl.value || norm <= 0) return 0; return Math.min(totalCalories() / norm, 1); }

function render() {
  entriesEl.textContent = "";
  const listTitleEl = document.getElementById("list-title");
  if (listTitleEl) listTitleEl.textContent = viewingDate ? t("historyDay") + " " + viewingDate + " — " + t("historyOf") : t("listTitle");

  if (entries.length === 0) {
    const li = document.createElement("li");
    li.textContent = t("emptyHint");
    entriesEl.appendChild(li);
  } else {
    entries.forEach((entry) => {
      const product = findProduct(entry.productId);
      if (!product) return;
      const v = unitValue(entry);
      if (!v) return;

      const li = document.createElement("li");
      const textSpan = document.createElement("span");
      const mealName = entry.meal ? t("meal" + entry.meal.charAt(0).toUpperCase() + entry.meal.slice(1)) : "";
      const unitSuffix = entry.unit === "pcs" ? t("unitPcsShort") : t("gramsSuffix");
      textSpan.textContent =
        product[currentLang] + " — " + entry.grams + " " + unitSuffix + " — " + v.calories + " " + t("kcalSuffix") +
        (mealName ? " · " + mealName : "") +
        " · " + t("proteinLabel") + " " + Math.round(v.protein) +
        " · " + t("fatLabel") + " " + Math.round(v.fat) +
        " · " + t("carbsLabel") + " " + Math.round(v.carbs);

      const deleteBtn = document.createElement("button");
      deleteBtn.textContent = t("deleteButton");
      deleteBtn.dataset.id = entry.id;
      deleteBtn.addEventListener("click", () => removeEntry(entry.id));

      li.appendChild(textSpan);
      li.appendChild(deleteBtn);
      entriesEl.appendChild(li);
    });
  }

  const total = totalCalories();
  totalTextEl.textContent = t("totalText", { calories: total });

  const oldMealsBox = document.getElementById("meals-box");
  if (oldMealsBox && oldMealsBox.parentNode) oldMealsBox.parentNode.removeChild(oldMealsBox);
  const mealsBox = document.createElement("div");
  mealsBox.id = "meals-box";
  MEALS.forEach((m) => { const p = document.createElement("p"); p.className = "meal-line"; p.textContent = t("meal" + m.charAt(0).toUpperCase() + m.slice(1)) + ": " + totalCaloriesByMeal(m) + " " + t("kcalSuffix"); mealsBox.appendChild(p); });
  totalTextEl.parentNode.insertBefore(mealsBox, totalTextEl.nextSibling);

  let barTrack = document.getElementById("norm-bar-track");
  if (!barTrack) { barTrack = document.createElement("div"); barTrack.id = "norm-bar-track"; mealsBox.parentNode.insertBefore(barTrack, mealsBox.nextSibling); }
  const fillWidth = Math.round(progressFraction() * 100);
  let barFill = barTrack.querySelector(".norm-bar-fill");
  if (!barFill) { barFill = document.createElement("div"); barFill.className = "norm-bar-fill"; barTrack.appendChild(barFill); }
  barFill.style.width = fillWidth + "%";
  barFill.textContent = total + " / " + (normEl.value || "—") + " " + t("kcalSuffix") + (fillWidth < 100 ? " · " + fillWidth + "%" : " — предел");
  if (fillWidth >= 100) barFill.classList.add("over");
  else barFill.classList.remove("over");

  const oldMacros = document.getElementById("macros-line");
  if (oldMacros && oldMacros.parentNode) oldMacros.parentNode.removeChild(oldMacros);
  const macros = totalMacros();
  const macrosLine = document.createElement("p");
  macrosLine.id = "macros-line";
  macrosLine.textContent = t("proteinLabel") + ": " + macros.protein + " · " + t("fatLabel") + ": " + macros.fat + " · " + t("carbsLabel") + ": " + macros.carbs + " " + t("per100Suffix");
  barTrack.parentNode.insertBefore(macrosLine, barTrack.nextSibling);

  if (!normEl.value) { remainingTextEl.textContent = t("remainingNone"); }
  else { const left = Number(normEl.value) - total; if (left >= 0) remainingTextEl.textContent = t("remainingText", { remaining: left }); else remainingTextEl.textContent = t("remainingOver", { over: Math.abs(left) }); }

  const newDayBtn = document.getElementById("new-day-button");
  if (newDayBtn) newDayBtn.style.display = viewingDate ? "none" : "inline-block";
  const backBtn = document.getElementById("history-back-button");
  if (backBtn) backBtn.style.display = viewingDate ? "inline-block" : "none";
}

function addEntry() {
  const rawVal = selectEl.value;
  const productId = rawVal.startsWith("custom:") ? rawVal : Number(rawVal);
  const grams = Number(gramsEl.value);
  if (!productId || !grams || grams <= 0) return;
  const product = findProduct(productId);
  const unit = unitSelectEl ? unitSelectEl.value : "g";
  if (unit === "pcs" && (!product || !product.perPcs)) return;   // 2-й контур: «шт» у без-штучного не пускать
  const meal = mealSelectEl ? mealSelectEl.value : "breakfast";

  entries.push({ id: Date.now(), productId: productId, grams: grams, unit: unit, meal: meal });
  gramsEl.value = "";

  selectEl.innerHTML = "";
  fillProductSelect();
  fillUnitSelect();                       // после смены продукта «шт» снова disabled у риса

  render();
  saveEntries();
}

function removeEntry(id) { entries = entries.filter((entry) => entry.id !== id); render(); saveEntries(); }

function clearAllEntries() { if (entries.length === 0) return; if (!window.confirm(t("clearAllConfirm"))) return; entries = []; render(); saveEntries(); }

const addBtn = document.getElementById("add-button");
addBtn.addEventListener("click", addEntry);

// --- Язык (как было + единица) ---
function applyLang() {
  const textMap = { title: "title", normLabel: "norm-label", productLabel: "product-label", gramsLabel: "grams-label", addButton: "add-button", listTitle: "list-title", langLabel: "lang-label" };
  for (const key in textMap) { const el = document.getElementById(textMap[key]); if (el) el.textContent = t(key); }
  normEl.placeholder = t("normPlaceholder");
  gramsEl.placeholder = t("gramsPlaceholder");
  selectEl.innerHTML = ""; fillProductSelect();
  if (mealSelectEl) fillMealSelect();
  if (unitSelectEl) { const unitLabelEl = document.getElementById("unit-label"); if (unitLabelEl) unitLabelEl.textContent = t("unitLabel"); fillUnitSelect(); }
  const clearBtn = document.getElementById("clear-all-button"); if (clearBtn) clearBtn.textContent = t("clearAllButton");
  const newDayBtnEl = document.getElementById("new-day-button"); if (newDayBtnEl) newDayBtnEl.textContent = t("newDayButton");
  const backBtnEl = document.getElementById("history-back-button"); if (backBtnEl) backBtnEl.textContent = t("historyBack");
  renderHistory();
  renderCustomForm();
  render();
}

const langRuBtn = document.getElementById("lang-ru");
const langEnBtn = document.getElementById("lang-en");
langRuBtn.addEventListener("click", () => setLang("ru"));
langEnBtn.addEventListener("click", () => setLang("en"));

currentLang = loadLang();
document.documentElement.lang = currentLang;
normEl.value = loadNorm();
normEl.addEventListener("input", () => { render(); saveNorm(); });

// --- Поиск (как было) ---
const searchWrap = document.createElement("div");
searchWrap.id = "search-wrap";
searchInputEl = document.createElement("input");
searchInputEl.id = "search-input";
searchInputEl.type = "text";
searchInputEl.placeholder = "Поиск…";
searchInputEl.setAttribute("aria-label", "Поиск продукта");
function filteredProducts() { const q = searchInputEl ? searchInputEl.value.trim().toLowerCase() : ""; if (!q) return allProducts(); return allProducts().filter((p) => p.ru.toLowerCase().includes(q) || p.en.toLowerCase().includes(q)); }
searchInputEl.addEventListener("input", () => { selectEl.innerHTML = ""; fillProductSelect(); });
searchWrap.appendChild(searchInputEl);
selectEl.parentNode.insertBefore(searchWrap, selectEl);

// --- Свой продукт (тела — из твоего рабочего app.js; не заглушки, не «новое») ---
let customNameEl = null, customCalEl = null, customProtEl = null, customFatEl = null, customCarbsEl = null;

function renderCustomForm() {
  const panel = document.getElementById("custom-panel");
  if (!panel) return;
  const oldBox = document.getElementById("custom-box");
  if (oldBox && oldBox.parentNode) oldBox.parentNode.removeChild(oldBox);
  const wrap = document.createElement("div");
  wrap.id = "custom-box";

  const h = document.createElement("h3");
  h.textContent = t("customTitle");
  wrap.appendChild(h);

  const nameInput = document.createElement("input");
  nameInput.id = "custom-name";
  nameInput.type = "text";
  nameInput.placeholder = t("customNamePlaceholder");
  wrap.appendChild(nameInput);
  customNameEl = nameInput;

  const fieldDefs = [
    ["calories", "customCaloriesLabel"],
    ["protein", "customProteinLabel"],
    ["fat", "customFatLabel"],
    ["carbs", "customCarbsLabel"]
  ];
  fieldDefs.forEach(([idSuffix, labelKey]) => {
    const input = document.createElement("input");
    input.id = "custom-" + idSuffix;
    input.type = "number";
    input.min = "0";
    input.step = "0.1";
    input.placeholder = t(labelKey);
    wrap.appendChild(input);
    if (idSuffix === "calories") customCalEl = input;
    else if (idSuffix === "protein") customProtEl = input;
    else if (idSuffix === "fat") customFatEl = input;
    else customCarbsEl = input;
  });

  const saveBtn = document.createElement("button");
  saveBtn.id = "custom-save-button";
  saveBtn.textContent = t("customAddButton");
  saveBtn.addEventListener("click", addCustomProduct);
  wrap.appendChild(saveBtn);

  const statusP = document.createElement("p");
  statusP.id = "custom-status";
  statusP.className = "status-line";
  wrap.appendChild(statusP);

  panel.appendChild(wrap);
}

function addCustomProduct() {
  const name = customNameEl.value.trim();
  if (!name) { statusLine("customEmptyName"); return; }
  const calories = Number(customCalEl.value);
  if (!calories || calories <= 0) { statusLine("customZeroCal"); return; }
  const protein = Number(customProtEl.value) || 0;
  const fat = Number(customFatEl.value) || 0;
  const carbs = Number(customCarbsEl.value) || 0;

  const id = "custom:" + (customProducts.length + 1) + ":" + Date.now();
  customProducts.push({
    id: id, ru: name, en: name,
    caloriesPer100: Math.round(calories),
    proteinPer100: Math.round(protein * 10) / 10,
    fatPer100: Math.round(fat * 10) / 10,
    carbsPer100: Math.round(carbs * 10) / 10,
    perPcs: null          // у своих продуктов «шт» недоступно (нет perPcs) — не NaN
  });
  saveCustomProducts();

  customNameEl.value = ""; customCalEl.value = ""; customProtEl.value = ""; customFatEl.value = ""; customCarbsEl.value = "";
  statusLine("customSaved");

  selectEl.innerHTML = "";
  fillProductSelect();
}

function statusLine(key) { const el = document.getElementById("custom-status"); if (el) el.textContent = t(key); }

const customPanel = document.createElement("section");
customPanel.id = "custom-panel";
customPanel.className = "panel";
document.querySelector(".app").appendChild(customPanel);
renderCustomForm();

// --- «Очистить всё» + «Новый день» (панель «Записи», над списком) ---
const clearAllBtn = document.createElement("button");
clearAllBtn.id = "clear-all-button";
clearAllBtn.type = "button";
clearAllBtn.textContent = t("clearAllButton");
clearAllBtn.addEventListener("click", clearAllEntries);
entriesEl.parentNode.insertBefore(clearAllBtn, entriesEl);

const newDayBtnEl2 = document.createElement("button");
newDayBtnEl2.id = "new-day-button";
newDayBtnEl2.type = "button";
newDayBtnEl2.textContent = t("newDayButton");
newDayBtnEl2.addEventListener("click", () => { if (window.confirm(t("newDayConfirm"))) newDay(); });
entriesEl.parentNode.insertBefore(newDayBtnEl2, entriesEl);   // «Новый день» перед «Очистить всё» (порядок создания)

// --- Приём пищи: select после «Граммы» ---
const mealWrap = document.createElement("div");
mealWrap.id = "meal-wrap";
const mealLabel = document.createElement("label");
mealLabel.id = "meal-label";
mealLabel.textContent = t("mealLabel");
mealWrap.appendChild(mealLabel);
mealSelectEl = document.createElement("select");
mealSelectEl.id = "meal-select";
mealWrap.appendChild(mealSelectEl);
gramsEl.parentNode.insertBefore(mealWrap, gramsEl.nextSibling);
fillMealSelect();

// --- Единица: select после «Граммы», ДО приёма пищи ---
const unitWrap = document.createElement("div");
unitWrap.id = "unit-wrap";
const unitLabelEl2 = document.createElement("label");
unitLabelEl2.id = "unit-label";
unitLabelEl2.textContent = t("unitLabel");
unitWrap.appendChild(unitLabelEl2);
unitSelectEl = document.createElement("select");
unitSelectEl.id = "unit-select";
unitWrap.appendChild(unitSelectEl);
gramsEl.parentNode.insertBefore(unitWrap, gramsEl.nextSibling);   // после граммов, до приёма пищи
fillUnitSelect();
selectEl.addEventListener("change", fillUnitSelect);   // сменил продукт → «шт» снова disabled у без-штучного

// --- История (заголовок + даты + «Вернуться»; рендер из ЗАГРУЖЕННОГО history — не из {}) ---
const historyPanel = document.createElement("section");
historyPanel.id = "history-panel";
historyPanel.className = "panel";
const historyTitle = document.createElement("h2");
historyTitle.id = "history-title";
historyTitle.textContent = t("historyTitle");
historyPanel.appendChild(historyTitle);

const historyList = document.createElement("div");
historyList.id = "history-list";
historyPanel.appendChild(historyList);

const backBtnEl2 = document.createElement("button");
backBtnEl2.id = "history-back-button";
backBtnEl2.type = "button";
backBtnEl2.textContent = t("historyBack");
backBtnEl2.style.display = "none";
backBtnEl2.addEventListener("click", backToToday);
historyPanel.appendChild(backBtnEl2);

document.querySelector(".app").appendChild(historyPanel);

function renderHistory() {
  const titleEl = document.getElementById("history-title");
  if (titleEl) titleEl.textContent = t("historyTitle");
  const listEl = document.getElementById("history-list");
  if (!listEl) return;
  listEl.innerHTML = "";
  const dates = Object.keys(history).sort().reverse();   // из loadHistory() (вызван ВЫШЕ), не из {}
  if (dates.length === 0) { const p = document.createElement("p"); p.textContent = t("historyEmpty"); p.className = "status-line"; listEl.appendChild(p); return; }
  dates.forEach((date) => {
    const row = document.createElement("div");
    row.className = "history-row";
    const dateBtn = document.createElement("button");
    dateBtn.textContent = date + " (" + history[date].length + ")" + (viewingDate === date ? " — открыт" : "");
    dateBtn.dataset.date = date;
    dateBtn.addEventListener("click", () => viewHistoryDay(date));
    const delBtn = document.createElement("button");
    delBtn.textContent = "×";
    delBtn.className = "history-delete";
    delBtn.title = t("historyDeleteHint");
    delBtn.dataset.date = date;
    delBtn.addEventListener("click", (ev) => { ev.stopPropagation(); deleteHistoryDay(date); });
    row.appendChild(dateBtn);
    row.appendChild(delBtn);
    listEl.appendChild(row);
  });
}

// --- Поздравление (блок скрыт; maybeCongrat открывает один раз) ---
const congratBox = document.createElement("section");
congratBox.id = "congrat-box";
congratBox.className = "panel";
congratBox.style.display = "none";
const congratsTitle = document.createElement("h2");
congratsTitle.id = "congrat-title";
congratBox.appendChild(congratsTitle);
const congratsText = document.createElement("p");
congratsText.id = "congrat-text";
congratBox.appendChild(congratsText);
document.querySelector(".app").appendChild(congratBox);

// --- Конец файла (порядок важен): loadHistory() уже вызван ВЫШЕ (let history = loadHistory();),
//    до этих трёх. Не «fill…; render(); loadHistory();» — иначе первый renderHistory рисует {}.
fillProductSelect();
renderHistory();      // из уже загруженного history (после F5 — из localStorage, не «пусто»)
maybeCongrat();
render();