const MACROS_BY_CATEGORY = {
  meat:    { calories: 165, protein: 22,  fat: 8,   carbs: 0 },
  poultry: { calories: 140, protein: 23,  fat: 5,   carbs: 0 },
  fish:    { calories: 150, protein: 20,  fat: 7,   carbs: 0 },
  grain:   { calories: 120, protein: 3,   fat: 1,   carbs: 25 },
  oats:    { calories: 370, protein: 12,  fat: 7,   carbs: 62 },
  veg:     { calories: 35,  protein: 2,   fat: 0.3, carbs: 7 },
  fruit:   { calories: 60,  protein: 0.7, fat: 0.2, carbs: 15 },
  dairy:   { calories: 130, protein: 12,  fat: 6,   carbs: 4 },
  cheese:  { calories: 380, protein: 24,  fat: 30,  carbs: 2 },
  nut:     { calories: 600, protein: 18,  fat: 50,  carbs: 20 },
  sweet:   { calories: 420, protein: 4,   fat: 12,  carbs: 75 },
  egg:     { calories: 155, protein: 13,  fat: 11,  carbs: 1 }
};

const BASE_PRODUCTS = [
  ["Курица (грудка)",       "Chicken (breast)",      "poultry"],
  ["Курица (бедро)",        "Chicken (thigh)",       "poultry"],
  ["Курица (копчёная)",     "Chicken (smoked)",      "poultry"],
  ["Говядина (вырезка)",    "Beef (sirloin)",        "meat"],
  ["Говядина (тушёная)",    "Beef (stewed)",         "meat"],
  ["Свинина (вырезка)",     "Pork (loin)",           "meat"],
  ["Свинина (жареная)",     "Pork (fried)",          "meat"],
  ["Индейка (филе)",        "Turkey (fillet)",       "poultry"],
  ["Баранина",              "Lamb",                  "meat"],
  ["Лосось",                "Salmon",                "fish"],
  ["Тунец (консервы)",      "Tuna (canned)",         "fish"],
  ["Треска",                "Cod",                   "fish"],
  ["Скумбрия",              "Mackerel",              "fish"],
  ["Креветки",              "Shrimp",                "fish"],
  ["Рис (варёный)",         "Rice (cooked)",         "grain"],
  ["Рис (жареный)",         "Rice (fried)",          "grain"],
  ["Гречка (варёная)",      "Buckwheat (cooked)",    "grain"],
  ["Овсянка (на воде)",     "Oatmeal (water)",       "oats"],
  ["Овсянка (на молоке)",   "Oatmeal (milk)",        "oats"],
  ["Макароны (варёные)",    "Pasta (cooked)",        "grain"],
  ["Хлеб (белый)",          "Bread (white)",         "grain"],
  ["Хлеб (цельнозерновой)", "Bread (whole grain)",   "grain"],
  ["Картофель (варёный)",   "Potato (boiled)",       "veg"],
  ["Картофель (жареный)",   "Potato (fried)",        "veg"],
  ["Картофель (пюре)",      "Potato (mashed)",       "veg"],
  ["Брокколи",              "Broccoli",              "veg"],
  ["Цветная капуста",       "Cauliflower",           "veg"],
  ["Морковь",               "Carrot",                "veg"],
  ["Огурец",                "Cucumber",              "veg"],
  ["Помидор",               "Tomato",                "veg"],
  ["Свёкла",                "Beetroot",              "veg"],
  ["Шпинат",                "Spinach",               "veg"],
  ["Яблоко",                "Apple",                 "fruit"],
  ["Банан",                 "Banana",                "fruit"],
  ["Апельсин",              "Orange",                "fruit"],
  ["Виноград",              "Grapes",                "fruit"],
  ["Клубника",              "Strawberry",            "fruit"],
  ["Арбуз",                 "Watermelon",            "fruit"],
  ["Груша",                 "Pear",                  "fruit"],
  ["Творог (5%)",           "Cottage cheese (5%)",   "dairy"],
  ["Творог (9%)",           "Cottage cheese (9%)",   "dairy"],
  ["Молоко (2.5%)",         "Milk (2.5%)",           "dairy"],
  ["Молоко (3.2%)",         "Milk (3.2%)",           "dairy"],
  ["Кефир",                 "Kefir",                 "dairy"],
  ["Сметана (15%)",         "Sour cream (15%)",      "dairy"],
  ["Йогурт (натуральный)",  "Yogurt (plain)",        "dairy"],
  ["Сыр (твёрдый)",         "Cheese (hard)",         "cheese"],
  ["Сыр (плавленый)",       "Cheese (processed)",    "cheese"],
  ["Моцарелла",             "Mozzarella",            "cheese"],
  ["Яйцо (куриное)",        "Egg (chicken)",         "egg"],
  ["Яйцо (перепелиное)",    "Egg (quail)",           "egg"],
  ["Грецкий орех",          "Walnut",                "nut"],
  ["Миндаль",               "Almond",                "nut"],
  ["Арахис",                "Peanut",                "nut"],
  ["Фундук",                "Hazelnut",              "nut"],
  ["Мёд",                   "Honey",                 "sweet"],
  ["Шоколад (тёмный)",      "Chocolate (dark)",      "sweet"],
  ["Печенье",               "Cookies",               "sweet"],
  ["Мороженое",             "Ice cream",             "sweet"],
  ["Сахар",                 "Sugar",                 "sweet"],
  ["Нут",                   "Chickpeas",             "grain"],
  ["Чечевица",              "Lentils",               "grain"],
  ["Тофу",                  "Tofu",                  "veg"]
];

const COOK_SUFFIXES = [
  { ru: "",             en: "",           mul: 1.00 },
  { ru: " (варёный)",   en: " (boiled)",  mul: 0.85 },
  { ru: " (жареный)",   en: " (fried)",   mul: 1.25 },
  { ru: " (запечённый)",en: " (baked)",   mul: 1.10 },
  { ru: " (тушёный)",   en: " (stewed)",  mul: 0.95 },
  { ru: " (копчёный)",  en: " (smoked)",  mul: 1.20 },
  { ru: " (консервы)",  en: " (canned)",  mul: 0.90 },
  { ru: " (на пару)",   en: " (steamed)", mul: 0.80 }
];

function categoryOf(nameRu) {
  const map = {
    "курица": "poultry", "индейка": "poultry",
    "говядина": "meat", "свинина": "meat", "баранина": "meat",
    "лосось": "fish", "тунец": "fish", "треска": "fish", "скумбрия": "fish", "креветки": "fish",
    "рис": "grain", "гречка": "grain", "макароны": "grain", "хлеб": "grain", "нут": "grain", "чечевица": "grain",
    "овсянка": "oats", "овсяные": "oats",
    "картофель": "veg", "брокколи": "veg", "капуста": "veg", "морковь": "veg", "огурец": "veg",
    "помидор": "veg", "свёкла": "veg", "шпинат": "veg", "тофу": "veg",
    "яблоко": "fruit", "банан": "fruit", "апельсин": "fruit", "виноград": "fruit",
    "клубника": "fruit", "арбуз": "fruit", "груша": "fruit",
    "творог": "dairy", "молоко": "dairy", "кефир": "dairy", "сметана": "dairy", "йогурт": "dairy",
    "сыр": "cheese", "моцарелла": "cheese",
    "яйцо": "egg",
    "грецкий": "nut", "миндаль": "nut", "арахис": "nut", "фундук": "nut",
    "мёд": "sweet", "шоколад": "sweet", "печенье": "sweet", "мороженое": "sweet", "сахар": "sweet"
  };
  const key = Object.keys(map).find((k) => nameRu.toLowerCase().includes(k));
  return key ? map[key] : "veg";
}

function buildProducts() {
  const out = [];
  let id = 1;
  BASE_PRODUCTS.forEach(([ru, en, cat]) => {
    const baseMacros = MACROS_BY_CATEGORY[cat] || MACROS_BY_CATEGORY.veg;
    COOK_SUFFIXES.forEach((suf) => {
      out.push({
        id: id++,
        ru: ru + suf.ru,
        en: en + suf.en,
        caloriesPer100: Math.round(baseMacros.calories * suf.mul),
        proteinPer100: Math.round(baseMacros.protein * suf.mul * 10) / 10,
        fatPer100: Math.round(baseMacros.fat * suf.mul * 10) / 10,
        carbsPer100: Math.round(baseMacros.carbs * suf.mul * 10) / 10
      });
    });
  });
  return out;
}

const PRODUCTS = buildProducts();