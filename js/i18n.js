const I18N = {
  ru: {
    title: "Счётчик калорий",
    normLabel: "Дневная норма, ккал",
    normPlaceholder: "например, 2000",
    productLabel: "Продукт",
    gramsLabel: "Граммы",
    gramsPlaceholder: "100",
    addButton: "Добавить",
    listTitle: "Записи",
    emptyHint: "Пока пусто — добавь продукт",
    totalText: "Итого за день: {calories} ккал",
    remainingText: "Остаток: {remaining} ккал",
    remainingOver: "Остаток: превышено на {over} ккал",
    remainingNone: "Остаток: — (введи норму)",
    langLabel: "Язык",
    warnNoNorm: "Сначала введи дневную норму — без неё остаток не посчитать.",
    deleteButton: "Удалить",
    gramsSuffix: "г",
    kcalSuffix: "ккал",
    proteinLabel: "Белки",
    fatLabel: "Жиры",
    carbsLabel: "Углеводы",
    per100Suffix: "на 100 г",
    customTitle: "Свой продукт",
    customNameLabel: "Название",
    customNamePlaceholder: "например, Мой творожок",
    customCaloriesLabel: "Ккал на 100 г",
    customProteinLabel: "Белки на 100 г",
    customFatLabel: "Жиры на 100 г",
    customCarbsLabel: "Углеводы на 100 г",
    customAddButton: "Сохранить продукт",
    customSaved: "Продукт сохранён — теперь он в списке.",
    customEmptyName: "Введи название — без него продукт не сохранится.",
    customZeroCal: "Введи калории больше 0 — иначе продукт не посчитать.",
    clearAllButton: "Очистить всё",
    clearAllConfirm: "Удалить все записи дня? Это не уберёт продукты из списка — только записи.",
    clearedStatus: "Все записи удалены.",
    mealLabel: "Приём пищи",
    mealBreakfast: "Завтрак",
    mealLunch: "Обед",
    mealDinner: "Ужин",
    mealSnack: "Перекус",
    newDayButton: "Новый день",
    newDayConfirm: "Записи этого дня уйдут в историю (по дате). Вернуться к ним можно будет в любой момент.",
    newDayDone: "День закрыт — записи в истории.",
    historyTitle: "История по датам",
    historyEmpty: "История пуста — закрой первый день кнопкой «Новый день».",
    historyBack: "Вернуться к сегодня",
    historyDay: "День",
    historyOf: "из",
    historyDeleteConfirm: "Удалить этот день из истории? Записи дня пропадут навсегда (сегодняшние не тронутся).",
    historyDeleteHint: "Удалить день из истории",
    congratsTitle: "Месяц с счётчиком!",
    congratsText: "Прошёл месяц с первого сохранённого дня. За всё время — {total} ккал за {days} дн.",
    congratsDays: "дн.",
    unitLabel: "Единица",
    unitGrams: "граммы",
    unitPcs: "штуки",
    unitPcsShort: "шт"
  },
  en: {
    title: "Calorie Counter",
    normLabel: "Daily goal, kcal",
    normPlaceholder: "e.g. 2000",
    productLabel: "Food",
    gramsLabel: "Grams",
    gramsPlaceholder: "100",
    addButton: "Add",
    listTitle: "Entries",
    emptyHint: "Empty — add a food",
    totalText: "Total today: {calories} kcal",
    remainingText: "Left: {remaining} kcal",
    remainingOver: "Over by {over} kcal",
    remainingNone: "Left: — (set a goal)",
    langLabel: "Language",
    warnNoNorm: "Set your daily goal first — left-overs need it.",
    deleteButton: "Remove",
    gramsSuffix: "g",
    kcalSuffix: "kcal",
    proteinLabel: "Protein",
    fatLabel: "Fat",
    carbsLabel: "Carbs",
    per100Suffix: "per 100 g",
    customTitle: "Custom food",
    customNameLabel: "Name",
    customNamePlaceholder: "e.g. My cottage cheese",
    customCaloriesLabel: "Kcal per 100 g",
    customProteinLabel: "Protein per 100 g",
    customFatLabel: "Fat per 100 g",
    customCarbsLabel: "Carbs per 100 g",
    customAddButton: "Save food",
    customSaved: "Food saved — now it’s in the list.",
    customEmptyName: "Enter a name — without it the food won’t save.",
    customZeroCal: "Enter calories above 0 — otherwise it won’t count.",
    clearAllButton: "Clear all",
    clearAllConfirm: "Delete all entries of the day? This won’t remove foods from the list — only entries.",
    clearedStatus: "All entries removed.",
    mealLabel: "Meal",
    mealBreakfast: "Breakfast",
    mealLunch: "Lunch",
    mealDinner: "Dinner",
    mealSnack: "Snack",
    newDayButton: "New day",
    newDayConfirm: "Today’s entries go to history (by date). You can return to them any time.",
    newDayDone: "Day closed — entries are in history.",
    historyTitle: "History by date",
    historyEmpty: "History is empty — close your first day with “New day”.",
    historyBack: "Back to today",
    historyDay: "Day",
    historyOf: "of",
    historyDeleteConfirm: "Delete this day from history? The day’s entries will be gone for good (today’s stay).",
    historyDeleteHint: "Delete day from history",
    congratsTitle: "One month with the counter!",
    congratsText: "A month passed since the first saved day. Total over everything — {total} kcal across {days} days.",
    congratsDays: "days",
    unitLabel: "Unit",
    unitGrams: "grams",
    unitPcs: "pieces",
    unitPcsShort: "pcs"
  }
};

let currentLang = "ru";

function t(key, values) {
  let str = I18N[currentLang][key];
  if (!str) return key;
  if (values) {
    for (const k in values) {
      str = str.replace("{" + k + "}", values[k]);
    }
  }
  return str;
}

const LANG_KEY = "calorie-counter-lang";

function loadLang() {
  const saved = localStorage.getItem(LANG_KEY);
  return saved === "ru" || saved === "en" ? saved : "ru";
}

function saveLang(lang) {
  localStorage.setItem(LANG_KEY, lang);
}

function setLang(lang) {
  if (lang !== "ru" && lang !== "en") return;
  currentLang = lang;
  saveLang(lang);
  document.documentElement.lang = lang;
  applyLang();
}