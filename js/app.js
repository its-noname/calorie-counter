const selectEl = document.getElementById("product-select");
const gramsEl = document.getElementById("grams-input");
const normEl = document.getElementById("norm-input");
const entriesEl = document.getElementById("entries-list");
const totalTextEl = document.getElementById("total-text");
const remainingTextEl = document.getElementById("remaining-text");

let searchInputEl = null;
let mealSelectEl = null;

// --- Свой продукт (отдельный ключ, не трогает PRODUCTS) ---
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

// --- История по датам (исправлено: открытие дня работает, удаление дня есть) ---
const HISTORY_KEY = "calorie-counter-history";
const CONGRAT_KEY = "calorie-counter-congrat-shown";

function loadHistory() {
  const raw = localStorage.getItem(HISTORY_KEY);
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}
function saveHistory() { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); }
let history = loadHistory();

function todayKey() { return new Date().toISOString().slice(0, 10); }

// Новый день: слияние (не замена), обнуление, сохранение обоих ключей.
function newDay() {
  if (entries.length === 0) { render(); return; }
  const key = todayKey();
  history[key] = (history[key] || []).concat(entries.map((e) => ({ ...e, date: key })));
  entries = [];
  saveEntries();
  saveHistory();
  viewingDate = null;
  renderHistory();
  render();
}

// ИСПРАВЛЕНИЕ 1. Открыть день из истории: ПОДМЕНИТЬ entries копией (не ссылкой!), перерисовать.
// До этого клик по дате вызывал viewHistoryDay, но render()/renderHistory() не звались —
// список оставался сегодняшним, «посмотреть» не работало. Теперь: копия записей даты в entries,
// заголовок «День … — из», кнопки «Новый день/Очистить» прячутся, «Вернуться» появляется.
let viewingDate = null;

function viewHistoryDay(date) {
  viewingDate = date;
  entries = (history[date] || []).map((e) => ({ ...e }));   // КОПИЯ — случайное «Добавить» при просмотре не пишет в историю
  renderHistory();                                          // подсветить открытую дату + перерисовать кнопки
  render();                                                 // показать записи ЭТОГО дня (не сегодняшнего)
}

function backToToday() {
  viewingDate = null;
  entries = loadEntries();      // живые записи (не то, что было в просмотре)
  renderHistory();
  render();
}

// ИСПРАВЛЕНИЕ 2. Удалить день из истории (по дате). Не трогает сегодняшние записи и другие даты.
// Вызывается кнопкой-× у даты. После удаления — «Вернуться к сегодня», если был открыт удалённый день.
function deleteHistoryDay(date) {
  if (!window.confirm(t("historyDeleteConfirm"))) return;   // защита от случайного клика (как «Очистить всё»)
  if (!history[date]) return;                               // уже нет — не падать
  const wasViewing = viewingDate === date;                  // удаляем день, который открыт на экране?
  delete history[date];
  saveHistory();
  if (wasViewing) backToToday();                            // открыт удалённый день → вернуться к сегодня
  renderHistory();                                          // дата исчезла из списка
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
  const totalAll = Object.values(history).flat().reduce((sum, e) => {
    const product = findProduct(e.productId);
    return sum + (product ? (Number(e.grams) / 100) * product.caloriesPer100 : 0);
  }, 0);
  box.style.display = "block";
  document.getElementById("congrat-title").textContent = t("congratsTitle");
  document.getElementById("congrat-text").textContent =
    t("congratsText", { total: Math.round(totalAll), days: daysPassed }) + " " + t("congratsDays");
}

// --- Расчёты (без изменений) ---

function totalCalories() {
  let sum = 0;
  entries.forEach((entry) => {
    const product = findProduct(entry.productId);
    if (product) sum += (Number(entry.grams) / 100) * product.caloriesPer100;
  });
  return Math.round(sum);
}

function totalCaloriesByMeal(meal) {
  let sum = 0;
  entries.forEach((entry) => {
    if (entry.meal !== meal) return;
    const product = findProduct(entry.productId);
    if (product) sum += (Number(entry.grams) / 100) * product.caloriesPer100;
  });
  return Math.round(sum);
}

function totalMacros() {
  let protein = 0, fat = 0, carbs = 0;
  entries.forEach((entry) => {
    const product = findProduct(entry.productId);
    if (product) {
      const g = Number(entry.grams) / 100;
      protein += g * product.proteinPer100;
      fat     += g * product.fatPer100;
      carbs   += g * product.carbsPer100;
    }
  });
  return { protein: Math.round(protein), fat: Math.round(fat), carbs: Math.round(carbs) };
}

function progressFraction() {
  const norm = Number(normEl.value);
  if (!normEl.value || norm <= 0) return 0;
  return Math.min(totalCalories() / norm, 1);
}

function render() {
  entriesEl.textContent = "";

  const listTitleEl = document.getElementById("list-title");
  if (listTitleEl) {
    listTitleEl.textContent = viewingDate
      ? t("historyDay") + " " + viewingDate + " — " + t("historyOf")
      : t("listTitle");
  }

  if (entries.length === 0) {
    const li = document.createElement("li");
    li.textContent = t("emptyHint");
    entriesEl.appendChild(li);
  } else {
    entries.forEach((entry) => {
      const product = findProduct(entry.productId);
      if (!product) return;

      const li = document.createElement("li");
      const textSpan = document.createElement("span");
      const mealName = entry.meal ? t("meal" + entry.meal.charAt(0).toUpperCase() + entry.meal.slice(1)) : "";
      textSpan.textContent =
        product[currentLang] + " — " + entry.grams + " " + t("gramsSuffix") + " — " +
        Math.round((Number(entry.grams) / 100) * product.caloriesPer100) + " " + t("kcalSuffix") +
        (mealName ? " · " + mealName : "") +
        " · " + t("proteinLabel") + " " + Math.round((Number(entry.grams) / 100) * product.proteinPer100) +
        " · " + t("fatLabel") + " " + Math.round((Number(entry.grams) / 100) * product.fatPer100) +
        " · " + t("carbsLabel") + " " + Math.round((Number(entry.grams) / 100) * product.carbsPer100);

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
  MEALS.forEach((m) => {
    const p = document.createElement("p");
    p.className = "meal-line";
    p.textContent = t("meal" + m.charAt(0).toUpperCase() + m.slice(1)) + ": " + totalCaloriesByMeal(m) + " " + t("kcalSuffix");
    mealsBox.appendChild(p);
  });
  totalTextEl.parentNode.insertBefore(mealsBox, totalTextEl.nextSibling);

  let barTrack = document.getElementById("norm-bar-track");
  if (!barTrack) {
    barTrack = document.createElement("div");
    barTrack.id = "norm-bar-track";
    mealsBox.parentNode.insertBefore(barTrack, mealsBox.nextSibling);
  }
  const fillWidth = Math.round(progressFraction() * 100);
  let barFill = barTrack.querySelector(".norm-bar-fill");
  if (!barFill) {
    barFill = document.createElement("div");
    barFill.className = "norm-bar-fill";
    barTrack.appendChild(barFill);
  }
  barFill.style.width = fillWidth + "%";
  barFill.textContent = total + " / " + (normEl.value || "—") + " " + t("kcalSuffix") + (fillWidth < 100 ? " · " + fillWidth + "%" : " — предел");
  if (fillWidth >= 100) barFill.classList.add("over");
  else barFill.classList.remove("over");

  const oldMacros = document.getElementById("macros-line");
  if (oldMacros && oldMacros.parentNode) oldMacros.parentNode.removeChild(oldMacros);

  const macros = totalMacros();
  const macrosLine = document.createElement("p");
  macrosLine.id = "macros-line";
  macrosLine.textContent =
    t("proteinLabel") + ": " + macros.protein + " · " + t("fatLabel") + ": " + macros.fat + " · " +
    t("carbsLabel") + ": " + macros.carbs + " " + t("per100Suffix");
  barTrack.parentNode.insertBefore(macrosLine, barTrack.nextSibling);

  if (!normEl.value) {
    remainingTextEl.textContent = t("remainingNone");
  } else {
    const left = Number(normEl.value) - total;
    if (left >= 0) remainingTextEl.textContent = t("remainingText", { remaining: left });
    else remainingTextEl.textContent = t("remainingOver", { over: Math.abs(left) });
  }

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
  const meal = mealSelectEl ? mealSelectEl.value : "breakfast";

  entries.push({ id: Date.now(), productId: productId, grams: grams, meal: meal });
  gramsEl.value = "";

  selectEl.innerHTML = "";
  fillProductSelect();

  render();
  saveEntries();
}

function removeEntry(id) {
  entries = entries.filter((entry) => entry.id !== id);
  render();
  saveEntries();
}

function clearAllEntries() {
  if (entries.length === 0) return;
  if (!window.confirm(t("clearAllConfirm"))) return;
  entries = [];
  render();
  saveEntries();
}

const addBtn = document.getElementById("add-button");
addBtn.addEventListener("click", addEntry);

// --- Язык ---

function applyLang() {
  const textMap = {
    title: "title", normLabel: "norm-label", productLabel: "product-label",
    gramsLabel: "grams-label", addButton: "add-button", listTitle: "list-title",
    langLabel: "lang-label"
  };
  for (const key in textMap) {
    const el = document.getElementById(textMap[key]);
    if (el) el.textContent = t(key);
  }
  normEl.placeholder = t("normPlaceholder");
  gramsEl.placeholder = t("gramsPlaceholder");

  selectEl.innerHTML = "";
  fillProductSelect();

  if (mealSelectEl) fillMealSelect();

  const clearBtn = document.getElementById("clear-all-button");
  if (clearBtn) clearBtn.textContent = t("clearAllButton");
  const newDayBtnEl = document.getElementById("new-day-button");
  if (newDayBtnEl) newDayBtnEl.textContent = t("newDayButton");
  const backBtnEl = document.getElementById("history-back-button");
  if (backBtnEl) backBtnEl.textContent = t("historyBack");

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

normEl.addEventListener("input", render);

// --- Поиск ---

const searchWrap = document.createElement("div");
searchWrap.id = "search-wrap";

searchInputEl = document.createElement("input");
searchInputEl.id = "search-input";
searchInputEl.type = "text";
searchInputEl.placeholder = "Поиск…";
searchInputEl.setAttribute("aria-label", "Поиск продукта");

function filteredProducts() {
  const q = searchInputEl ? searchInputEl.value.trim().toLowerCase() : "";
  if (!q) return allProducts();
  return allProducts().filter((p) =>
    p.ru.toLowerCase().includes(q) || p.en.toLowerCase().includes(q)
  );
}

searchInputEl.addEventListener("input", () => {
  selectEl.innerHTML = "";
  fillProductSelect();
});

searchWrap.appendChild(searchInputEl);
selectEl.parentNode.insertBefore(searchWrap, selectEl);

// --- Форма «Свой продукт» ---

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
    ["protein",  "customProteinLabel"],
    ["fat",      "customFatLabel"],
    ["carbs",    "customCarbsLabel"]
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
    carbsPer100: Math.round(carbs * 10) / 10
  });
  saveCustomProducts();

  customNameEl.value = ""; customCalEl.value = ""; customProtEl.value = ""; customFatEl.value = ""; customCarbsEl.value = "";
  statusLine("customSaved");

  selectEl.innerHTML = "";
  fillProductSelect();
}

function statusLine(key) {
  const el = document.getElementById("custom-status");
  if (el) el.textContent = t(key);
}

const customPanel = document.createElement("section");
customPanel.id = "custom-panel";
customPanel.className = "panel";
document.querySelector(".app").appendChild(customPanel);
renderCustomForm();

// --- «Очистить всё» и «Новый день» (панель «Записи», над списком) ---
const clearAllBtn = document.createElement("button");
clearAllBtn.id = "clear-all-button";
clearAllBtn.type = "button";
clearAllBtn.textContent = t("clearAllButton");
clearAllBtn.addEventListener("click", clearAllEntries);
entriesEl.parentNode.insertBefore(clearAllBtn, entriesEl);

const newDayBtn = document.createElement("button");
newDayBtn.id = "new-day-button";
newDayBtn.type = "button";
newDayBtn.textContent = t("newDayButton");
newDayBtn.addEventListener("click", () => {
  if (window.confirm(t("newDayConfirm"))) newDay();
});
entriesEl.parentNode.insertBefore(newDayBtn, entriesEl);   // перед <ul>; порядок: «Новый день», затем «Очистить всё»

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

// --- Панель истории (заголовок + список дат + «Вернуться к сегодня») + блок поздравления ---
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

const backBtn = document.createElement("button");
backBtn.id = "history-back-button";
backBtn.type = "button";
backBtn.textContent = t("historyBack");
backBtn.style.display = "none";
backBtn.addEventListener("click", backToToday);
historyPanel.appendChild(backBtn);

document.querySelector(".app").appendChild(historyPanel);

// ИСПРАВЛЕНИЕ 3. Наполнение истории: у каждой даты — строка «дата (N)» + кнопка-× «удалить день».
// Клик по дате (не по ×) — открыть день (viewHistoryDay). Клик по × — удалить день (deleteHistoryDay).
// До этого у дат не было кнопки-× — «удалить историю» было нечем (видел список, а убрать день нельзя).
function renderHistory() {
  const titleEl = document.getElementById("history-title");
  if (titleEl) titleEl.textContent = t("historyTitle");
  const listEl = document.getElementById("history-list");
  if (!listEl) return;
  listEl.innerHTML = "";

  const dates = Object.keys(history).sort().reverse();
  if (dates.length === 0) {
    const p = document.createElement("p");
    p.textContent = t("historyEmpty");
    p.className = "status-line";
    listEl.appendChild(p);
    return;
  }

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
    delBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();            // клик по × не должен открывать день (иначе откроется и тут же спросит удаление)
      deleteHistoryDay(date);
    });

    row.appendChild(dateBtn);
    row.appendChild(delBtn);
    listEl.appendChild(row);
  });
}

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

fillProductSelect();
render();
maybeCongrat();