import { laws } from "./study-data.js";
let normal = (text) =>
  String(text ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[̀́]/gu, "")
    .replaceAll("ё", "е")
    .replace(/²|\^2/g, "2")
    .replace(/³|\^3/g, "3")
    .replace(/[−﹣－]/gu, "-")
    .trim();
let group = "[ \xA0  ]";
let numeric =
  "[+-]?(?:(?:\\d{1,3}(?:" + group + "\\d{3})+|\\d+)(?:[.,]\\d+)?|[.,]\\d+)(?:[eе][+-]?\\d+)?";
let readNumber = (raw) => {
  const text = normal(raw);
  if (!new RegExp("^" + numeric + "$", "u").test(text)) return NaN;
  const n = Number(text.replace(new RegExp(group, "gu"), "").replace(",", ".").replace("е", "e"));
  if (n === 0 && /[1-9]/.test(text.split(/[eе]/)[0])) return NaN;
  return Number.isFinite(n) ? n : NaN;
};
let numbers = () => new RegExp(numeric, "g");
let pattern = (text) =>
  normal(text)
    .replace(numbers(), "#")
    .replace(/\s+/g, "")
    .replace(/[.?]+$/, "");
let templates = new Map(laws.map((law2) => [pattern(law2.sample), law2]));
let help =
  "Укажи, что найти, и запиши каждое число с единицей. Например: «Найди скорость, путь 100 м за 20 с».";
let units = {
  м: ["s", 1],
  см: ["s", 0.01],
  мм: ["s", 1e-3],
  км: ["s", 1e3],
  с: ["t", 1],
  сек: ["t", 1],
  мин: ["t", 60],
  ч: ["t", 3600],
  мс: ["t", 1e-3],
  кг: ["m", 1],
  г: ["m", 1e-3],
  т: ["m", 1e3],
  "м/с": ["v", 1],
  "км/ч": ["v", 1 / 3.6],
  "м/с2": ["b", 1],
  н: ["f", 1],
  "н/м": ["k", 1],
  дж: ["j", 1],
  кдж: ["j", 1e3],
  м2: ["q", 1],
  см2: ["q", 1e-4],
  л: ["u", 1e-3],
  мл: ["u", 1e-6],
  м3: ["u", 1],
  см3: ["u", 1e-6],
  ом: ["r", 1],
  ком: ["r", 1e3],
  в: ["w", 1],
  а: ["i", 1],
  ма: ["i", 1e-3],
  "°": ["a", 1],
};
let namePatterns = [
  ["км (?:в час|за час)|km/h", "км/ч"],
  ["м в секунду|m/s", "м/с"],
  ["километр(?:а|ов|ы)?", "км"],
  ["метр(?:а|ов|ы)?|m", "м"],
  ["сантиметр(?:а|ов|ы)?", "см"],
  ["час(?:а|ов|ы)?", "ч"],
  ["минут(?:у|ы|а)?", "мин"],
  ["секунд(?:у|ы|а)?|c|s", "с"],
  ["килограмм(?:а|ов|ы)?|kg", "кг"],
  ["грамм(?:а|ов|ы)?", "г"],
  ["ньютон(?:а|ов|ы)?", "н"],
  ["вольт(?:а|ов|ы)?|v", "в"],
  ["ом(?:а|ов|ы)|ω", "ом"],
  ["kω", "ком"],
  ["ампер(?:а|ов|ы)?", "а"],
  ["градус(?:а|ов|ы)?", "°"],
  ["литр(?:а|ов|ы)?", "л"],
];
let basicSymbols = {
  s: "s м",
  h: "h м",
  l: "l м",
  v: "v м/с",
  m: "m кг",
  t: "t с",
  b: "a м/с²",
  a: "α °",
  f: "F Н",
  k: "k Н/м",
  q: "S м²",
  u: "V м³",
  j: "A Дж",
  r: "R Ом",
  i: "I А",
  w: "U В",
};
let templateUnits = {
  aX: "°;",
  rC: "Ом;Ф",
  LC: "Гн;Ф",
  sY: "м;",
  HD: "мкм;мкм",
  uU: "л;л",
  sS: "м;м",
  WP: "мВт;%",
  Qs: "Кл;м",
  vB: "м/с;Тл",
  Nt: ";с",
  ml: "кг;м",
  KM: "К;кг/моль",
  H: "нм",
  wi: "В;А",
  vs: "м/с;м",
  K: "К",
  t: "с",
  EA: "эВ;эВ",
  Cw: "Ф;В",
};
let qRe = () =>
  new RegExp(
    "(?<![\\d.,+\\-])(" +
      numeric +
      ")\\s*(" +
      Object.keys(units)
        .sort((a, b) => b.length - a.length)
        .join("|") +
      ")(?![\\p{L}\\d/])",
    "gu",
  );
let fmt = new Intl.NumberFormat("ru-RU", { useGrouping: false, maximumFractionDigits: 5 });
let num = (n) =>
  Math.abs(n) >= 1e7 || (n !== 0 && Math.abs(n) < 1e-5)
    ? n
        .toExponential(4)
        .replace(/\.?0+e/, "e")
        .replace(".", ",")
    : fmt.format(n);
let features = (text) =>
  new Set(
    normal(text)
      .split(/[^\p{L}]+/u)
      .flatMap((word) =>
        Array.from({ length: Math.max(0, word.length - 2) }, (_, i) => word.slice(i, i + 3)),
      ),
  );
let known = laws.map((l) => features(l.title + " " + l.tokens));
let message = (title, body) => ({ title, body });
function matches(law2, query2) {
  const n = normal(query2),
    hay = normal(
      [law2.title, law2.sample, law2.formula, law2.group, law2.tokens, law2.note, law2.unit].join(" "),
    );
  const compact = (x) => x.replace(/[\s·⋅*×]/g, "").replace(/(?<=\d)[.,](?=\d)/g, ",");
  return (
    compact(normal(law2.formula)).includes(compact(n)) ||
    n.split(/\s+/).every((word) => hay.includes(word))
  );
}
function combine(law2, values, symbols, unitList) {
  if (law2.keys === "HD" && values[0] > values[1])
    return message("Нет максимума", "Для первого порядка длина волны превышает период решётки.");
  if (law2.keys === "sS" && values[0] === values[1])
    return message(
      "Изображение на бесконечности",
      "Предмет расположен в фокусе. Выходящие лучи параллельны.",
    );
  if (law2.keys === "EA" && values[0] < values[1])
    return message("Нет фотоэффекта", "Энергия фотона меньше работы выхода.");
  const result = law2.compute(...values);
  if (!Number.isFinite(result))
    return message("Проверь числа", "Проверь порядок величин.\n\n" + law2.sample);
  const map = { g: "10" },
    given = symbols
      .map((s, i) => s + " = " + num(values[i]) + (unitList[i] ? " " + unitList[i] : ""))
      .join(" · ");
  symbols.forEach((s, i) => {
    map[s] = (values[i] < 0 ? "(" + num(values[i]) + ")" : num(values[i])) + (s === "α" ? "°" : "");
  });
  let rhs = law2.formula.split("=")[1].trim();
  if (law2.title === "Сила Архимеда") map["ρ"] = "1000";
  switch (law2.keys) {
    case "uU":
      map["p₀"] = "100";
      break;
    case "Qs":
      map["q₁"] = "10⁻⁹";
      map.k = "9·10⁹";
      break;
    case "vB":
      rhs = "1,04397·10⁻⁸·v / B";
      break;
    case "Nt":
      map["ΔΦ"] = "0,001";
      break;
    case "KM":
      map.R = "8,314";
      break;
    case "K":
      map.k = "1,380649·10⁻²³";
      break;
    case "H":
      rhs = "1239,84 / λ";
      break;
  }
  const keyPat = Object.keys(map)
    .sort((a, b) => b.length - a.length)
    .join("|");
  rhs = rhs.replace(new RegExp(keyPat, "gu"), (simulation) => map[simulation]);
  if (law2.keys === "aX" && result === 0) rhs = "Покой";
  return {
    title: "Ответ: " + num(result) + " " + law2.unit,
    law: law2.title,
    given,
    formula: law2.formula,
    substitution: rhs + " ≈ " + num(result) + " " + law2.unit,
    body: law2.note,
    result,
  };
}
function answer(question) {
  const text = normal(question);
  if (!text) return message("Введи условие", help);
  if (text.length > 2e3) return message("Сократи условие", help);
  const templ = templates.get(pattern(text));
  if (templ?.inputs) {
    const values2 = (text.match(numbers()) || []).map(
      (x, i) => readNumber(x) * (i ? templ.scaleB : templ.scaleA),
    );
    const symbols = templ.inputs.split(" "),
      unitList = templateUnits[templ.keys]?.split(";") ?? [];
    const valid =
      values2.length === symbols.length &&
      values2.every(
        (v, i) =>
          Number.isFinite(v) &&
          (v > 0 ||
            (i === 0 && (templ.keys === "Qs" || (templ.keys === "sS" && v < 0))) ||
            (v === 0 &&
              ["μ", "α", "R", "E", "A", "U", "t"].includes(symbols[i]) &&
              templ.keys !== "rC")),
      );
    if (!valid)
      return message("Проверь значения", "Нужны допустимые для этой модели значения.\n" + templ.sample);
    if (
      (templ.keys === "aX" && values2[0] > 90) ||
      (templ.keys === "WP" && values2[1] > 100) ||
      (templ.keys === "sY" && !Number.isInteger(values2[1])) ||
      (templ.keys === "Nt" && !Number.isInteger(values2[0]))
    )
      return message(
        "Проверь диапазон",
        "Угол от 0° до 90°, доля от 0 до 100%. Числа витков и гармоник должны быть целыми.",
      );
    return combine(templ, values2, symbols, unitList);
  }
  if (!/\d/.test(text)) {
    if (/^(привет|здравствуй|что ты умеешь|помощь)/.test(text))
      return message(
        "Чем помочь?",
        "Могу объяснить формулу или разобрать задачу в одно действие. Выбери пример в разделе «Формулы» или напиши свой.\n\n" +
          help,
      );
    if (
      /(?:^|[^\p{L}])сил[ауые]?(?!\p{L})/u.test(text) &&
      !/тяжест|архимед|ток|притяж|работ|давлен/.test(text)
    )
      return {
        title: "Сила",
        formula: "F = m · a",
        body: "Сила характеризует взаимодействие тел и измеряется в ньютонах. Равнодействующая задаёт ускорение тела.\nНапример: «Масса 3 кг, ускорение 2 м/с². Найди силу».",
      };
  }
  if (/из воды|в стекло|из стекла|в масле|с сопротивлением воздуха|с учетом сопротивления/.test(text))
    return message(
      "Другие условия",
      "В справочнике указаны границы каждой модели. Для разных сред и сопротивления воздуха открой 3D-опыты.",
    );
  let cleaned = text.replace(/(?<=[\p{L}])\s*\/\s*(?=\p{L})/gu, "/");
  for (const [name, code] of namePatterns)
    cleaned = cleaned.replace(
      new RegExp("(?<=\\d)\\s*(?:" + name + ")(?![\\p{L}\\d/])", "gu"),
      " " + code,
    );
  const data = new Map();
  let rest = cleaned.replace(qRe(), (whole, n, u) => {
    const [dimension, factor] = units[u];
    if (data.has(dimension)) return "?0";
    data.set(dimension, readNumber(n) * factor);
    return " ";
  });
  if (/\d/.test(rest))
    return message(
      "Проверь единицы",
      help + "\nНе повторяй величины. Используй м/с², кг, с, Н, В, Ом или °.",
    );
  const meanings = { v: "скорость", s: "путь", t: "время", i: "силу тока", u: "напряжение", f: "силу" };
  rest = rest.replace(
    /(?:найти|найди|определи|вычисли)\s+([vstfiu])(?!\p{L})/gu,
    (_, s) => "найди " + meanings[s],
  );
  if (/(?:^|[^\p{L}])ток[ау]?(?!\p{L})/u.test(rest) && !/сил|напряж|сопротив/.test(rest))
    rest += " сила тока";
  const falling = /пад|урони|бросили вниз|скорость у земли/.test(rest),
    query2 = features(rest);
  const target =
    rest.match(
      /(?:найти|найди(?:те)?|определи(?:те)?|вычисли(?:те)?|рассчитай(?:те)?)\s+([^.,?!]+)/,
    )?.[1] ?? "";
  const intent = features(target);
  const multiple =
    /(?:\sи\s|\sили\s)(?:каков[аы]?\s+|чему\s+равн[аыо]\s+)?(?:врем|частот|период|скорост|ускорен|давлен|угол|путь|сил[ауые]|сопротивлен|напряжен|дальност|работ[ауые]|энерги|мощност|плотност)/iu;
  const requestedSentence = target ? rest.slice(rest.indexOf(target)).split(/[.?!]/)[0] : "";
  if (data.size && !templ && multiple.test(requestedSentence))
    return message(
      "Что нужно найти?",
      "Укажи одну искомую величину: помощник решает задачи в одно действие.",
    );
  if (
    data.size &&
    !templ &&
    falling &&
    /пад|высот/.test(rest) &&
    (/скорост|врем/.test(target) || !target) &&
    data.size > 1
  )
    return message(
      "Уточни условие",
      "В этой справочной задаче для свободного падения из покоя нужна только высота. Для других условий открой 3D-опыт.",
    );
  const asks =
    Boolean(target) ||
    /сколько|каков[аоы]?|какой|какая|какое|какие|чему\s+равн|как\s+быстро|за\s+какое|\?/.test(rest);
  if (data.size && !templ && !asks && !/закон\s+ома/.test(rest))
    return message("Что нужно найти?", "Назови одну искомую величину.\n" + help);
  const rank = laws
    .map((law3, i) => ({
      law: law3,
      score:
        [...known[i]].reduce((sum, f) => sum + Number(query2.has(f)) + 3 * Number(intent.has(f)), 0) /
        Math.sqrt(known[i].size),
    }))
    .filter(
      ({ law: law3, score }) =>
        (!data.size || !law3.inputs) &&
        score > 0 &&
        (falling || law3.keys !== "h") &&
        (law3.title !== "Закон Ома" || /ток|ома|ампер/.test(rest)),
    )
    .sort((a, b) => b.score - a.score);
  if (!rank.length) return message("Не удалось выбрать формулу", help);
  if (!data.size) {
    if (rank[0].score < 0.65 && !rest.includes("сил")) return message("Уточни тему", help);
    const law3 = rank[0].law;
    return {
      title: law3.title,
      formula: law3.formula,
      body: law3.note + "\n\nПопробуй пример\n" + law3.sample,
    };
  }
  const keyOf = (k) => (k === "l" || k === "h" ? "s" : k);
  const candidates = rank.filter(
    ({ law: law3 }) => law3.keys.length === data.size && [...law3.keys].every((k) => data.has(keyOf(k))),
  );
  if (!candidates.length || candidates[0].score < 0.38 || candidates[0].score < rank[0].score * 0.33)
    return message("Уточни условие", help + "\n\nПример по теме\n" + rank[0].law.sample);
  if (candidates.length > 1 && candidates[0].score - candidates[1].score < 0.12)
    return message(
      "Что нужно найти?",
      candidates
        .slice(0, 2)
        .map((x) => x.law.title)
        .join(" или ") + "? Уточни вопрос.",
    );
  const law2 = candidates[0].law;
  if (law2.keys === "u" && !/архимед|вод/.test(rest))
    return message("Уточни жидкость", "Для расчёта силы Архимеда в воде укажи погружённый объём.");
  if (law2.title === "Сила тяжести" && !/тяжест|притяж/.test(rest))
    return message(
      "Уточни вид силы",
      "Для силы тяжести уточни это в вопросе. Для второго закона Ньютона нужны масса и ускорение.",
    );
  const keys = [...law2.keys],
    values = keys.map((k) => data.get(keyOf(k)));
  if (
    values.some(
      (v, i) =>
        !Number.isFinite(v) ||
        v < 0 ||
        (v === 0 && "tkrilqmuv".includes(keys[i])) ||
        (keys[i] === "a" && v > 90),
    )
  )
    return message(
      "Проверь значения",
      "Для этих задач нужны допустимые величины. Угол задавай от 0° до 90°.",
    );
  const symbolPairs = keys.map((k) => basicSymbols[k].split(" "));
  if (law2.title === "Частота") symbolPairs[0][0] = "T";
  return combine(
    law2,
    values,
    symbolPairs.map(([s]) => s),
    symbolPairs.map(([, u]) => u),
  );
}
export { matches, normal, answer, readNumber };
