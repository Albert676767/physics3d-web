import { laws, examLaws, experimentNames, tips } from "./study-data.js";
import { matches, normal, answer, readNumber } from "./study-solver.js";
let make = (tag, cls, text) => {
  const node2 = document.createElement(tag);
  if (cls) node2.className = cls;
  if (text !== undefined) node2.textContent = text;
  return node2;
};
let btn = (text, action2, cls) => {
  const b = make("button", cls, text);
  b.type = "button";
  b.addEventListener("click", action2);
  return b;
};
let add = (node2, ...items) => {
  node2.append(...items);
  return node2;
};
let ids = [
  "free-fall",
  "projectile",
  "incline",
  "pendulum",
  "spring",
  "buoyancy",
  "reflection",
  "refraction",
  "ohm",
  "capacitor",
  "lc",
  "standing-wave",
  "diffraction",
  "isothermal",
  "lens",
  "half-mirror",
  "coulomb",
  "lorentz",
  "induction",
  "crane",
  "molecular",
  "photoelectric",
];
let draft = "";
let sampleCursor = 0;
let assistantField;
let assistantOutput;
let goPage;
let filters = new Map();
let cleanRouting;
let hadStudyRoute = false;
function routeFromHash() {
  const match = location.hash.match(/^#(formulas|exam|assistant)(?:\?([^#]*))?$/);
  return match
    ? { page: match[1], query: new URLSearchParams(match[2] ?? "").get("q")?.slice(0, 200) ?? "" }
    : null;
}
function setHash(page, query2 = "", replace = false) {
  const hash = page ? "#" + page + (query2 ? "?" + new URLSearchParams({ q: query2 }) : "") : "";
  hadStudyRoute = Boolean(page);
  if (location.hash === hash) return;
  const url = location.pathname + location.search + hash;
  window.history[replace ? "replaceState" : "pushState"](null, "", url);
}
function changeStudyPage(page) {
  const q = filters.get(page)?.field.value ?? "";
  setHash(page, q);
  goPage?.(page);
}
function setupRouting({ go, openExperiment }) {
  goPage = go;
  cleanRouting?.();
  const handleRoute = () => {
    const route = routeFromHash();
    if (!route) {
      if (hadStudyRoute && !location.hash) {
        hadStudyRoute = false;
        goPage?.("catalog");
      }
      return;
    }
    hadStudyRoute = true;
    const item = filters.get(route.page);
    if (item) {
      item.field.value = route.query;
      item.filter(route.query);
    }
    goPage?.(route.page);
  };
  const onLink = (e) => {
    const id = e.target.closest("button")?.id;
    if (id === "nav-lab" || id === "nav-history") {
      if (routeFromHash()) setHash("");
      return;
    }
    const page = id?.match(/^nav-(formulas|exam|assistant)$/)?.[1];
    if (page) setHash(page, filters.get(page)?.field.value ?? "");
  };
  document.addEventListener("click", onLink, true);
  window.addEventListener("hashchange", handleRoute);
  cleanRouting = () => {
    document.removeEventListener("click", onLink, true);
    window.removeEventListener("hashchange", handleRoute);
  };
  queueMicrotask(handleRoute);
  return typeof openExperiment === "function"
    ? (id) => {
        if (routeFromHash()) setHash("");
        openExperiment(id);
      }
    : undefined;
}
let guide = {
  title: "Как записать условие",
  body: "Путь 100 м за 20 с. Найди скорость.\n\nВ готовой задаче меняй числа, сохраняя порядок и единицы. Используй сокращения единиц, например кг, м/с, В, Ом.\n\nВ разделе «Формулы» нажми «Пример», чтобы подставить условие.",
};
function mathSegments(host, value) {
  let depth = 0,
    division = -1;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "(") depth++;
    if (value[i] === ")") depth--;
    if (!depth && value[i] === "/" && /\s/.test(value[i - 1] ?? "")) {
      division = i;
      break;
    }
  }
  if (division > 0) {
    const frac = make("span", "study-fraction");
    const numerator = make("span"),
      denominator = make("span");
    mathSegments(numerator, value.slice(0, division).trim());
    mathSegments(denominator, value.slice(division + 1).trim());
    host.append(add(frac, numerator, denominator));
    return;
  }
  const radical = value.match(/^(.*?)√\((.*)\)(.*)$/);
  if (radical && radical[2].includes(" / ")) {
    host.append(document.createTextNode(radical[1] + "√"));
    const root = make("span", "study-radicand");
    mathSegments(root, radical[2]);
    host.append(root, document.createTextNode(radical[3]));
    return;
  }
  host.append(document.createTextNode(value));
}
function math(value) {
  const row = make("div", "study-math");
  row.setAttribute("role", "img");
  row.setAttribute("aria-label", value);
  const visible = make("span", "study-math-parts");
  visible.setAttribute("aria-hidden", "true");
  const pieces = value.split(/\s([=≈])\s/);
  for (let i = 0; i < pieces.length; i++) {
    if (i % 2) visible.append(make("span", "study-equals", pieces[i]));
    else mathSegments(visible, pieces[i]);
  }
  return add(row, visible);
}
function heading(section2, title, extra) {
  const head = make("header", "study-heading");
  const h = make("h1", null, title);
  head.append(h);
  if (extra) head.append(extra);
  section2.append(head);
}
function search(section2, hint, filter) {
  const wrap = make("div", "study-search"),
    field = make("input");
  field.type = "search";
  field.maxLength = 200;
  field.placeholder = hint;
  field.setAttribute("aria-label", hint);
  const apply = () => {
    filter(field.value);
    if (!section2.hidden) setHash(section2.id, field.value, true);
  };
  const clear = btn(
    "\xD7",
    () => {
      field.value = "";
      apply();
      field.focus();
    },
    "study-clear",
  );
  clear.setAttribute("aria-label", "Очистить поиск");
  field.addEventListener("input", apply);
  filters.set(section2.id, { field, filter });
  section2.append(add(wrap, field, clear));
  return field;
}
function useSample(index, navigate = true) {
  draft = laws[index].sample;
  if (assistantField) {
    assistantField.value = draft;
    renderAnswer(guide);
  }
  if (navigate) changeStudyPage("assistant");
}
function renderAnswer(result) {
  if (!assistantOutput) return;
  assistantOutput.replaceChildren(make("h2", "study-answer-title", result.title));
  if (result.law) assistantOutput.append(make("h3", null, result.law));
  if (result.given) assistantOutput.append(make("p", "study-given", result.given));
  if (result.formula) assistantOutput.append(math(result.formula));
  if (result.substitution) assistantOutput.append(math(result.substitution));
  if (result.body) assistantOutput.append(make("p", "study-answer-body", result.body));
}
function showFormulas(section2) {
  heading(section2, "Формулы", btn("Перевод единиц", openConverter, "study-small"));
  const grid = make("div", "study-grid");
  function filter(term) {
    grid.replaceChildren();
    laws.forEach((law2, i) => {
      if (!matches(law2, term)) return;
      const card = make("article", "study-card");
      const head = add(
        make("div", "study-card-head"),
        make("h2", null, law2.title),
        btn("Пример ›", () => useSample(i), "study-link"),
      );
      card.append(head, math(law2.formula), make("p", "study-muted", law2.note));
      grid.append(card);
    });
    if (!grid.childElementCount)
      grid.append(make("p", "study-muted", "Ничего не найдено. Попробуй «скорость» или «Ом»."));
  }
  search(section2, "Поиск по теме, названию или формуле", filter);
  section2.append(grid);
  filter("");
}
function showExam(section2, openExperiment) {
  heading(section2, "К экзамену", make("span", "eyebrow", "22 ЗАДАЧИ"));
  const grid = make("div", "study-grid"),
    notes = make("div", "study-notes");
  function filter(term) {
    const needle = normal(term);
    grid.replaceChildren();
    for (let n = 0; n < examLaws.length; n++) {
      const index = examLaws[n],
        law2 = laws[index],
        title = experimentNames[n];
      if (!matches(law2, term) && !normal(title).includes(needle)) continue;
      const card = make("article", "study-card"),
        actions = make("div", "study-actions");
      actions.append(btn("Разобрать задачу ›", () => useSample(index), "study-link"));
      if (typeof openExperiment === "function")
        actions.append(btn("К опыту", () => openExperiment(ids[n]), "study-small"));
      card.append(
        make("h2", null, String(n + 1).padStart(2, "0") + "  " + title),
        make("p", null, law2.sample),
        actions,
      );
      grid.append(card);
    }
    if (!grid.childElementCount)
      grid.append(make("p", "study-muted", "Нет совпадений. Попробуй «линза» или «газ»."));
    notes.hidden = Boolean(needle);
  }
  search(section2, "Поиск по опыту или теме", filter);
  const tipGrid = make("div", "study-grid");
  tips.forEach(([title, rule, example, index], i) => {
    const card = make("article", "study-card");
    card.append(
      make("h3", null, String(i + 1).padStart(2, "0") + "  " + title),
      make("p", null, rule),
      make("p", "study-muted", example),
      btn("Разобрать задачу ›", () => useSample(index), "study-link"),
    );
    tipGrid.append(card);
  });
  notes.append(make("h2", null, "Памятки"), tipGrid);
  section2.append(grid, notes);
  filter("");
}
function showAssistant(section2) {
  heading(section2, "Помощник", make("span", "eyebrow", "ОФЛАЙН"));
  const stack = make("div", "study-assistant");
  const intro = make(
    "p",
    "study-muted",
    "Выбери пример или напиши задачу с единицами измерения. Помощник решает задачи в одно действие по справочнику.",
  );
  assistantField = make("textarea");
  assistantField.rows = 4;
  assistantField.maxLength = 2e3;
  assistantField.placeholder = "Например, «Как найти силу тока?»";
  assistantField.setAttribute("aria-label", "Условие задачи");
  assistantField.value = draft;
  assistantField.addEventListener("input", () => {
    draft = assistantField.value;
    renderAnswer(guide);
  });
  assistantOutput = make("article", "study-card study-solution");
  assistantOutput.setAttribute("aria-live", "polite");
  const actions = make("div", "study-actions study-assistant-actions");
  actions.append(
    btn("Разобрать", () => renderAnswer(answer(draft)), "primary"),
    btn("Другой пример", () => useSample(examLaws[sampleCursor++ % examLaws.length], false)),
  );
  stack.append(intro, assistantField, actions, assistantOutput);
  section2.append(stack);
  renderAnswer(guide);
}
function mountStudy({ go, openExperiment } = {}) {
  filters.clear();
  const openLab = setupRouting({ go, openExperiment });
  for (const [id, mount] of [
    ["formulas", showFormulas],
    ["exam", (node2) => showExam(node2, openLab)],
    ["assistant", showAssistant],
  ]) {
    const section2 = document.getElementById(id);
    if (!section2) continue;
    section2.classList.add("study-section");
    section2.replaceChildren();
    mount(section2);
  }
}
let unitGroups = [
  [
    "Длина",
    [
      ["м", 1],
      ["см", 0.01],
      ["мм", 1e-3],
      ["км", 1e3],
    ],
  ],
  [
    "Время",
    [
      ["с", 1],
      ["мс", 1e-3],
      ["мин", 60],
      ["ч", 3600],
    ],
  ],
  [
    "Скорость",
    [
      ["м/с", 1],
      ["км/ч", 1 / 3.6],
      ["см/с", 0.01],
    ],
  ],
  [
    "Масса",
    [
      ["кг", 1],
      ["г", 1e-3],
      ["мг", 1e-6],
      ["т", 1e3],
    ],
  ],
  [
    "Давление",
    [
      ["Па", 1],
      ["кПа", 1e3],
      ["МПа", 1e6],
      ["атм", 101325],
    ],
  ],
  [
    "Энергия",
    [
      ["Дж", 1],
      ["кДж", 1e3],
      ["Вт·ч", 3600],
      ["кВт·ч", 36e5],
    ],
  ],
  [
    "Объём",
    [
      ["м³", 1],
      ["л", 1e-3],
      ["мл", 1e-6],
    ],
  ],
  [
    "Ток",
    [
      ["А", 1],
      ["мА", 1e-3],
      ["мкА", 1e-6],
    ],
  ],
  [
    "Ёмкость",
    [
      ["Ф", 1],
      ["мкФ", 1e-6],
      ["нФ", 1e-9],
      ["пФ", 1e-12],
    ],
  ],
  [
    "Частота",
    [
      ["Гц", 1],
      ["кГц", 1e3],
      ["МГц", 1e6],
    ],
  ],
];
function convertUnits(group2, from2, to2, value) {
  if (!Number.isFinite(value)) return NaN;
  const a = unitGroups[group2]?.[1][from2]?.[1],
    b = unitGroups[group2]?.[1][to2]?.[1];
  return value * (a / b);
}
let category = 2;
let from = 1;
let to = 0;
let quantity = "72";
let converter;
let converterOpener;
let outFmt = new Intl.NumberFormat("ru-RU", { useGrouping: false, maximumSignificantDigits: 10 });
let expFmt = new Intl.NumberFormat("ru-RU", {
  useGrouping: false,
  notation: "scientific",
  maximumSignificantDigits: 10,
});
function createConverter() {
  const dialog = make("dialog", "study-converter");
  dialog.setAttribute("aria-labelledby", "study-c-title");
  document.body.append(dialog);
  const name = make("h2", null, "Перевод единиц");
  name.id = "study-c-title";
  const close = btn("\xD7", () => dialog.close(), "study-small");
  close.setAttribute("aria-label", "Закрыть перевод единиц");
  dialog.addEventListener("close", () => {
    if (converterOpener?.isConnected && converterOpener !== document.body) converterOpener.focus();
    converterOpener = null;
  });
  const categories = make("div", "study-groups");
  categories.setAttribute("aria-label", "Группа величин");
  const fields = make("div", "study-converter-fields");
  const input = make("input");
  input.type = "text";
  input.inputMode = "decimal";
  input.maxLength = 60;
  input.value = quantity;
  input.setAttribute("aria-label", "Величина");
  const fromSel = make("select"),
    toSel = make("select");
  fromSel.setAttribute("aria-label", "Из");
  toSel.setAttribute("aria-label", "В");
  const fromLabel = add(make("label", null, "Из"), fromSel),
    toLabel = add(make("label", null, "В"), toSel);
  const result = make("output");
  result.setAttribute("aria-live", "polite");
  function update() {
    const raw = input.value;
    const val = readNumber(raw),
      converted = convertUnits(category, from, to, val);
    result.removeAttribute("data-invalid");
    if (!Number.isFinite(val)) {
      result.textContent = "Введи число (можно с запятой).";
      result.dataset.invalid = "true";
      return;
    }
    if (!Number.isFinite(converted)) {
      result.textContent = "Слишком большое число.";
      return;
    }
    if (converted === 0 && val !== 0) {
      result.textContent = "Слишком маленькое число.";
      return;
    }
    result.textContent =
      (converted !== 0 && (Math.abs(converted) <= 1e-6 || Math.abs(converted) >= 1e10)
        ? expFmt
        : outFmt
      ).format(converted) +
      " " +
      unitGroups[category][1][to][0];
  }
  function refresh() {
    for (const [idx, select] of [
      [from, fromSel],
      [to, toSel],
    ]) {
      select.replaceChildren(
        ...unitGroups[category][1].map(([label3], i) => {
          const item = make("option", null, label3);
          item.value = i;
          return item;
        }),
      );
      select.value = String(idx);
    }
    for (const [i, b] of [...categories.children].entries())
      b.setAttribute("aria-pressed", String(i === category));
    update();
  }
  unitGroups.forEach(([label3], i) =>
    categories.append(
      btn(
        label3,
        () => {
          category = i;
          from = 0;
          to = 1;
          refresh();
        },
        "study-small",
      ),
    ),
  );
  fromSel.addEventListener("change", () => {
    from = Number(fromSel.value);
    update();
  });
  toSel.addEventListener("change", () => {
    to = Number(toSel.value);
    update();
  });
  input.addEventListener("input", () => {
    quantity = input.value;
    update();
  });
  fields.append(fromLabel, toLabel);
  dialog.append(
    add(make("div", "study-card-head"), name, close),
    categories,
    input,
    fields,
    btn("Поменять", () => {
      [from, to] = [to, from];
      refresh();
    }),
    result,
  );
  refresh();
  return dialog;
}
function openConverter() {
  if (!converter) converter = createConverter();
  if (!converter.open) {
    converterOpener = document.activeElement;
    converter.showModal();
    converter.querySelector("input").focus();
  }
}
export { mountStudy, openConverter, unitGroups, convertUnits };
