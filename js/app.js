import { preview, clearPreviews } from "./previews.js";
import { mountOrbitMark } from "./orbit-mark.js";
import { specs, model, normalize, planets } from "./physics.js?v=stand2";
import { mountStudy, openConverter } from "./study.js";
import { conditions, resultFields, mountWorkflows } from "./lab-workflows.js?v=stand2";
import { api } from "./browser-runs.js?v=stand2";
import { hasRuler, rulerText } from "./ruler-metrics.js";
const $ = (id) => document.getElementById(id);
const formats = new Map();
function formatNumber(n, d = 2) {
  if (!Number.isFinite(n)) return "—";
  if (!formats.has(d))
    formats.set(
      d,
      new Intl.NumberFormat("ru-RU", { minimumFractionDigits: d, maximumFractionDigits: d }),
    );
  return formats.get(d).format(n);
}
const el = (tag, cls, value) => {
  const a = document.createElement(tag);
  if (cls) a.className = cls;
  if (value !== undefined) a.textContent = value;
  return a;
};
const button = (caption, fn, cls) => {
  const a = el("button", cls, caption);
  a.type = "button";
  a.onclick = fn;
  return a;
};
let current = "free-fall";
let params = {};
let m;
let t = 0;
let state = "ready";
let frame = 0;
let last = 0;
let sceneApi;
let sequence = 0;
let viewRevision = 0;
let lastPaint = 0;
let catalogScroll = 0;
let lastRun = null;
let subfilter = 0;
const orbit = mountOrbitMark($("brand-orbit"));
let pendingWrites = Promise.resolve();
const sections = ["catalog", "experiment", "formulas", "exam", "assistant", "history"];
const prefs = { theme: "dark", fps: "60", quality: "1.5", motion: true, haptic: false };
try {
  const saved = JSON.parse(localStorage.getItem("physics3d-prefs") || "{}");
  for (const [key, allowed] of Object.entries({
    theme: ["dark", "light"],
    fps: ["30", "60"],
    quality: ["1", "1.5", "2"],
    motion: [true, false],
    haptic: [true, false],
  }))
    if (allowed.includes(saved?.[key])) prefs[key] = saved[key];
} catch {}
const tools = { vectors: false, trace: false, ruler: false, meters: false };
function applyPrefs() {
  document.documentElement.dataset.theme = prefs.theme;
  document.querySelector('meta[name="theme-color"]').content =
    prefs.theme === "light" ? "#f4f4f8" : "#101014";
  if (m) plot();
  document.documentElement.dataset.motion = prefs.motion ? "on" : "off";
  sceneApi?.preferences(prefs);
}
applyPrefs();
function section(name) {
  if (!$("catalog").hidden && name !== "catalog") catalogScroll = window.scrollY;
  ++viewRevision;
  for (const id of sections) $(id).hidden = id !== name;
  for (const key of ["lab", "formulas", "exam", "assistant", "history"]) {
    const a = $("nav-" + key),
      on = key === (name === "catalog" || name === "experiment" ? "lab" : name);
    a.classList.toggle("selected", on);
    a.setAttribute("aria-current", on ? "page" : "false");
  }
  if (name !== "experiment") pausePlayback();
  window.scrollTo(0, name === "catalog" ? catalogScroll : 0);
}
const groups = [
  "Все",
  "Механика",
  "Колебания и волны",
  "Оптика",
  "МКТ и тепло",
  "Электродинамика",
  "Кванты",
];
const subs = [
  [],
  ["Все", "Кинематика", "Динамика", "Статика", "Жидкости"],
  ["Все", "Колебания", "Волны"],
  ["Все", "Лучи", "Линзы", "Дифракция"],
  ["Все", "МКТ", "Термодинамика"],
  ["Все", "Ток", "Электростатика", "Магнетизм", "Индукция"],
  [],
];
// [Раздел, подраздел] для каждого номера опыта, начиная с 01.
const categoryMap = [
  [1, 1],
  [1, 1],
  [1, 2],
  [2, 1],
  [2, 1],
  [1, 4],
  [3, 1],
  [3, 1],
  [5, 1],
  [5, 1],
  [2, 1],
  [2, 2],
  [3, 3],
  [4, 2],
  [3, 2],
  [3, 1],
  [5, 2],
  [5, 3],
  [5, 4],
  [1, 3],
  [4, 1],
  [6, 0],
];
function renderChips(host, options, selected, change) {
  const kept = host.contains(document.activeElement) ? document.activeElement?.textContent : "";
  host.replaceChildren(
    ...options.map((title, id) => {
      const a = button(title, () => {
        change(id);
        [...host.children][id]?.focus();
      });
      if (host.id === "topics") a.dataset.topic = id;
      a.setAttribute("aria-pressed", String(selected === id));
      return a;
    }),
  );
  if (kept) [...host.children].find((x) => x.textContent === kept)?.focus();
  host.hidden = !options.length;
}
let topic = 0;
function catalog() {
  if ($("catalog").hidden) orbit.restart(prefs.motion);
  section("catalog");
  renderChips($("topics"), groups, topic, (id) => {
    topic = id;
    subfilter = 0;
    catalogScroll = 0;
    catalog();
  });
  renderChips($("subtopics"), subs[topic], subfilter, (id) => {
    subfilter = id;
    catalogScroll = 0;
    catalog();
  });
  clearPreviews();
  $("cards").replaceChildren();
  for (const [id, s] of Object.entries(specs)) {
    const [major, minor] = categoryMap[s.number - 1];
    if (topic && (topic !== major || (subfilter && subfilter !== minor))) continue;
    const a = button("", () => open(id), "card"),
      img = el("img");
    img.src = "./img/preview" + (s.number - 1) + ".webp";
    img.alt = "";
    img.loading = "lazy";
    const thumbnail = el("span", "thumbnail");
    a.dataset.topic = major;
    thumbnail.append(img, el("b", "experiment-no", String(s.number).padStart(2, "0")));
    preview(thumbnail, s.number - 1);
    a.append(
      thumbnail,
      el(
        "span",
        "eyebrow",
        (subs[major][minor] ?? s.topic).toUpperCase() +
          " / " +
          ([1, 3, 6, 7, 20].includes(s.number) ? "7–9" : "10–11"),
      ),
      el("strong", "", s.name),
      el("small", "", s.question),
    );
    $("cards").append(a);
  }
  window.scrollTo(0, catalogScroll);
}
$("nav-lab").onclick = catalog;
$("back").onclick = catalog;
$("nav-history").onclick = history;
for (const name of ["formulas", "exam", "assistant"]) $("nav-" + name).onclick = () => section(name);
mountStudy({ go: section, openExperiment: open });
const workflows = mountWorkflows({
  getCurrent: () => ({ experiment: current, parameters: { ...params }, spec: specs[current] }),
  openExperiment: open,
  notify: (text) => ($("save-status").textContent = text),
  lookupSpec: (id) => specs[id],
  makeRunSeries: seriesFor,
});
$("lab").onclick = () => {
  pausePlayback();
  workflows.openLab();
};
$("compare").onclick = async () => {
  pausePlayback();
  const id = current,
    view = viewRevision,
    button2 = $("compare");
  button2.disabled = true;
  try {
    await pendingWrites;
    const rows = await api("/api/runs");
    if (view !== viewRevision || document.querySelector("dialog[open]")) return;
    const same2 = rows.filter((r) => r.experiment === id);
    if (same2.length < 2) modal("Сравнение", "Заверши этот опыт с двумя разными наборами параметров.");
    else workflows.openCompare(same2);
  } catch {
    if (view === viewRevision && !document.querySelector("dialog[open]"))
      modal("Сравнение", "Не удалось загрузить результаты.");
  } finally {
    button2.disabled = false;
  }
};
$("report").onclick = () => {
  if (lastRun) workflows.printCurrent(lastRun);
};
$("defaults").onclick = () => {
  params = { ...specs[current].defaults };
  controls();
  ready();
};
$("expand").onclick = () => {
  const on = $("expand").getAttribute("aria-expanded") !== "true";
  $("expand").setAttribute("aria-expanded", String(on));
  $("expand").textContent = on ? "Свернуть" : "Развернуть";
  document.querySelector(".lab-grid").classList.toggle("expanded", on);
};
$("settings").onclick = () => {
  pausePlayback();
  settings();
};
$("instruments").onclick = () => instruments();
$("presets").onclick = () => showPresets();
$("timeline").oninput = () => {
  if (!m?.plot || !m.duration || $("experiment").hidden) return;
  stop();
  state = "paused";
  t = Math.max(0, Math.min(1, Number($("timeline").value) || 0)) * m.duration;
  buttons();
  redraw();
};
function seriesFor(id, p) {
  const obj = model(id, p);
  if (!obj.plot) return [];
  return Array.from({ length: 61 }, (_, i) => {
    const u = (obj.duration * i) / 60;
    return { time: u * (obj.plot.timeScale ?? 1), values: obj.at(u) };
  });
}
function choice(label3, key, options) {
  const line = el("label", "settings-item", label3),
    control = el("select");
  for (const [value, name] of options) {
    const o = el("option", "", name);
    o.value = value;
    control.append(o);
  }
  control.value = prefs[key];
  line.append(control);
  control.onchange = () => {
    prefs[key] = control.value;
    savePrefs();
  };
  return line;
}
function toggle(label3, obj, key, fn) {
  const line = el("label", "settings-item", label3),
    control = el("input");
  control.type = "checkbox";
  control.checked = !!obj[key];
  control.onchange = () => {
    obj[key] = control.checked;
    fn();
  };
  line.append(control);
  return line;
}
function savePrefs() {
  try {
    localStorage.setItem("physics3d-prefs", JSON.stringify(prefs));
  } catch {}
  applyPrefs();
  orbit.restart(prefs.motion);
}
function settings() {
  modal("Настройки", "Параметры сохраняются в этом браузере.");
  $("modal-extra").replaceChildren(
    choice("Тема", "theme", [
      ["dark", "Тёмная"],
      ["light", "Светлая"],
    ]),
    choice("Частота обновления", "fps", [
      ["60", "60 кадров/с"],
      ["30", "30 кадров/с"],
    ]),
    choice("Чёткость 3D", "quality", [
      ["1", "Обычная"],
      ["1.5", "Высокая"],
      ["2", "Максимальная"],
    ]),
    toggle("Анимация карточек", prefs, "motion", savePrefs),
    toggle("Виброотклик, если доступен", prefs, "haptic", savePrefs),
  );
}
document.addEventListener("click", (e) => {
  if (prefs.haptic && e.target.closest("button")) navigator.vibrate?.(12);
});
function instruments() {
  pausePlayback();
  modal("Приборы", "Приборы помогают читать сцену; масштаб стрелок условный.");
  const rows = [
    ["Векторы", "vectors"],
    ["След", "trace"],
  ];
  if (hasRuler(current)) rows.push(["Линейка", "ruler"]);
  if ([9, 10, 11, 19].includes(specs[current].number)) rows.push(["Вольтметр / амперметр", "meters"]);
  $("modal-extra").replaceChildren(
    ...rows.map(([label3, key]) => toggle(label3, tools, key, redraw)),
    button("Перевод единиц", () => {
      $("dialog").close();
      openConverter();
    }),
  );
}
function showPresets() {
  pausePlayback();
  const s = specs[current],
    list2 = s.presets ?? [{ name: "По умолчанию", parameters: s.defaults }];
  modal("Варианты", s.name);
  $("modal-extra").replaceChildren(
    ...list2.map((p) =>
      button(p.name, () => {
        $("dialog").close();
        params = { ...s.defaults, ...p.parameters };
        controls();
        ready();
      }),
    ),
  );
}
$("parameters").onsubmit = (e) => e.preventDefault();
function stop() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  last = 0;
}
function pausePlayback() {
  if (state !== "running") return;
  stop();
  state = "paused";
  buttons();
}
let speed = 1;
$("speed").onclick = () => {
  speed = speed === 0.25 ? 1 : speed / 2;
  $("speed").textContent = String(speed).replace(".", ",") + "×";
};
function open(id, previous) {
  if (!Object.hasOwn(specs, id)) return;
  current = id;
  speed = 1;
  $("speed").textContent = "1×";
  const number = specs[id].number;
  $("experiment-meta").textContent = "№ " + number + " · " + groups[categoryMap[number - 1][0]];
  try {
    params = normalize(id, { ...specs[id].defaults, ...previous });
  } catch {
    params = { ...specs[id].defaults };
  }
  section("experiment");
  $("expand").setAttribute("aria-expanded", "false");
  $("expand").textContent = "Развернуть";
  document.querySelector(".lab-grid").classList.remove("expanded");
  $("experiment-title").textContent = specs[id].name;
  controls();
  ready();
  $("experiment-title").tabIndex = -1;
  $("experiment-title").focus({ preventScroll: true });
}
function controls() {
  const form = $("parameters");
  form.replaceChildren();
  const selects = el("div", "selects");
  function select(key, label3, values) {
    const field = el("label", "field", label3),
      s = el("select");
    s.name = key;
    for (const [id, name] of values) {
      const o = el("option", "", name);
      o.value = id;
      s.append(o);
    }
    s.value = params[key];
    s.onchange = () => {
      params[key] = s.value;
      ready();
    };
    field.append(s);
    selects.append(field);
  }
  if (Object.hasOwn(params, "planet"))
    select(
      "planet",
      "Планета",
      Object.entries(planets).map(([id, p]) => [id, p.name]),
    );
  if (current === "free-fall")
    select("medium", "Среда", [
      ["vacuum", "Вакуум"],
      ["air", "Воздух"],
    ]);
  for (const [key, values] of Object.entries(specs[current].choices ?? {}))
    select(
      key,
      specs[current].choiceLabels?.[key] ??
        { media: "Среды", lens: "Тип линзы", gas: "Газ", metal: "Металл" }[key] ??
        "Режим",
      values,
    );
  if (selects.childNodes.length) form.append(selects);
  for (const [key, [min, max, step, label3, unit]] of Object.entries(specs[current].ranges)) {
    const field = el("div", "field"),
      row = el("div", "label-line"),
      out = el("span");
    const input = el("input");
    input.type = "range";
    input.setAttribute("aria-label", label3);
    input.min = min;
    input.max = max;
    input.step = step;
    input.value = params[key];
    input.name = key;
    const decimals2 = Math.max(0, (String(step).split(".")[1] ?? "").length);
    const render = () => {
      out.textContent = formatNumber(Number(input.value), decimals2) + " " + unit;
      input.style.setProperty("--progress", ((Number(input.value) - min) / (max - min)) * 100 + "%");
      input.setAttribute("aria-valuetext", out.textContent);
    };
    input.oninput = () => {
      if (input.disabled) return;
      params[key] = Number(input.value);
      render();
      ready();
    };
    render();
    row.append(document.createTextNode(label3), out);
    const band = el("div", "range-band");
    const adjust = (n) => {
      if (input.disabled) return;
      const value = Math.round((Number(input.value) - min) / step) * step + min + step * n;
      input.value = String(Number(Math.max(min, Math.min(max, value)).toFixed(decimals2)));
      input.dispatchEvent(new Event("input"));
    };
    const minus = button("−", () => adjust(-1)),
      plus = button("+", () => adjust(1));
    minus.setAttribute("aria-label", "Уменьшить: " + label3);
    plus.setAttribute("aria-label", "Увеличить: " + label3);
    minus.dataset.direction = "-1";
    plus.dataset.direction = "1";
    band.append(minus, input, plus);
    field.append(row, band);
    form.append(field);
  }
}
function ready() {
  stop();
  sequence++;
  t = 0;
  state = "ready";
  m = model(current, params);
  lastRun = null;
  $("report").disabled = true;
  $("save-status").textContent = "";
  redraw();
  buttons();
}
function buttons() {
  const ended = t >= m?.duration,
    replay = state === "done" || (state === "paused" && ended);
  const name = replay
    ? lastRun
      ? "Повторить"
      : "Старт заново"
    : { ready: "Старт", running: "Пауза", paused: "Продолжить" }[state];
  $("start").textContent = name;
  $("stage-start").textContent = name;
  const locked = state === "running" || state === "paused";
  const form = $("parameters");
  for (const input of form.elements) input.disabled = locked;
  for (const control of form.querySelectorAll("button[data-direction]")) {
    const slider = control.parentElement.querySelector("input[type=range]");
    control.disabled =
      locked ||
      (control.dataset.direction === "-1" ? +slider.value <= +slider.min : +slider.value >= +slider.max);
  }
  $("timeline").disabled = !(m?.plot && m.duration);
}
$("start").onclick = () => {
  if (!m || $("experiment").hidden) return;
  if (state === "running") {
    pausePlayback();
    return;
  }
  if (state === "done" || (state === "paused" && t >= m.duration)) ready();
  if (!m.duration) {
    finishExperiment();
    return;
  }
  state = "running";
  last = 0;
  lastPaint = 0;
  buttons();
  frame = requestAnimationFrame(loop);
};
$("reset").onclick = ready;
$("stage-start").onclick = () => $("start").click();
$("stage-reset").onclick = () => $("reset").click();
$("help").onclick = () => {
  pausePlayback();
  modal("Как это работает", specs[current].about);
};
$("close").onclick = () => $("dialog").close();
$("camera").onclick = () => sceneApi?.reset();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pausePlayback();
});
function finishExperiment() {
  t = m.duration;
  state = "done";
  stop();
  if (!lastRun) {
    lastRun = {
      experiment: current,
      parameters: { ...params },
      results: { ...m.results },
      createdAt: new Date().toISOString(),
      spec: specs[current],
      series: seriesFor(current, params),
    };
    $("report").disabled = false;
    workflows.onCompleted(lastRun);
    save();
  }
  buttons();
  redraw();
}
function loop(now) {
  if (state !== "running") return;
  if (last) t = Math.min(m.duration, t + speed * Math.min(0.25, (now - last) / 1e3));
  last = now;
  if (t >= m.duration) {
    finishExperiment();
    return;
  }
  if (now - lastPaint >= 1e3 / Number(prefs.fps) - 2) {
    lastPaint = now;
    redraw();
  }
  frame = requestAnimationFrame(loop);
}
function metric(label3, value) {
  const d = el("div", "metric");
  d.append(el("small", "", label3), el("strong", "", value));
  return d;
}
function redraw() {
  const p = planets[params.planet];
  $("gravity").textContent = p
    ? p.name + " · g = " + formatNumber(p.g, p.g === 10 ? 0 : 2) + " м/с²"
    : specs[current].topic;
  const xScale = m.plot?.timeScale ?? 1,
    timeUnit = m.plot?.timeUnit ?? "с";
  $("time").textContent =
    formatNumber(
      t * xScale * (timeUnit === "мс" ? 1e3 : timeUnit === "мкс" ? 1e6 : 1),
      xScale < 0.1 && timeUnit === "с" ? 6 : 2,
    ) +
    " " +
    timeUnit;
  $("timeline-time").textContent = $("time").textContent;
  $("plot-label").textContent = m.plot?.label ?? "";
  $("plot").parentElement.hidden = !m.plot;
  $("timeline-wrap").hidden = !m.plot || !m.duration;
  $("timeline").value = m.duration ? t / m.duration : 0;
  $("timeline").style.setProperty("--progress", Number($("timeline").value) * 100 + "%");
  $("timeline").setAttribute("aria-valuetext", $("time").textContent);
  const a = m.at(t);
  const cells =
    current === "free-fall"
      ? t >= m.duration
        ? [
            metric("Время · синий", formatNumber(m.results.timeLight) + " с"),
            metric("Время · оранжевый", formatNumber(m.results.timeHeavy) + " с"),
            metric("Скорость · синий", formatNumber(m.results.speedLight) + " м/с"),
            metric("Скорость · оранжевый", formatNumber(m.results.speedHeavy) + " м/с"),
          ]
        : [
            metric("Синий шар", formatNumber(a[0]) + " м"),
            metric("Оранжевый шар", formatNumber(a[1]) + " м"),
          ]
      : current === "pendulum"
        ? [
            metric("Отклонение", formatNumber(a[0], 1) + "°"),
            metric("Период", formatNumber(m.results.period) + " с"),
            metric(
              "Полные колебания",
              String(t >= m.duration ? 3 : Math.floor(t / m.results.period)) + " / 3",
            ),
          ]
        : metricsFor(current, m, state === "done" || state === "running" || state === "paused");
  const meter = m.metersAt?.(t);
  const instrument = [];
  const ruler = tools.ruler && hasRuler(current);
  if (ruler) {
    const text = rulerText(current, params, a);
    if (text) instrument.push(text);
  }
  if (tools.meters && meter) {
    const amp = meter.current;
    instrument.push("U " + formatNumber(meter.voltage) + " В");
    if (Number.isFinite(amp))
      instrument.push(
        "I " + (Math.abs(amp) < 0.1 ? formatNumber(amp * 1e3, 3) + " мА" : formatNumber(amp) + " А"),
      );
  } else if (tools.meters && current === "induction")
    instrument.push("ЭДС " + formatNumber(a[0], 1) + " мВ");
  const readout = $("instrument-readout"),
    instrumentText = instrument.join(" · ");
  if (readout.textContent !== instrumentText) readout.textContent = instrumentText;
  if (m.plot && current !== "free-fall" && current !== "pendulum" && state !== "done") {
    const unit = m.plot.unit ?? "";
    cells.unshift(
      metric(m.plot.label, formatNumber(a[0], Math.abs(a[0]) < 0.1 ? 3 : 2) + (unit ? " " + unit : "")),
    );
  }
  $("results").replaceChildren(...cells);
  plot();
  sceneApi?.draw(current, params, a, t, m, { ...tools, ruler });
}
function metricsFor(id, obj, show) {
  return (specs[id].labels ?? Object.keys(obj.results).map((k) => [k, k, "", 2])).map(
    ([k, label3, unit, digits]) => {
      const v = obj.results[k];
      return metric(
        label3,
        !show || v == null
          ? "—"
          : (typeof v === "number" ? formatNumber(v, digits ?? 2) : String(v)) +
              (unit ? " " + unit : ""),
      );
    },
  );
}
// Only the cursor moves during playback. Rebuild the static curve on resize or parameter change.
let chart;
function plot() {
  if (!m?.plot || !m.duration || $("experiment").hidden) return;
  const c = $("plot"),
    { width, height } = c.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  if (c.width !== Math.round(width * ratio) || c.height !== Math.round(height * ratio)) {
    c.width = Math.round(width * ratio);
    c.height = Math.round(height * ratio);
  }
  const base = c.getContext("2d");
  if (
    !chart ||
    chart.model !== m ||
    chart.width !== width ||
    chart.height !== height ||
    chart.ratio !== ratio ||
    chart.theme !== prefs.theme
  ) {
    const layer = document.createElement("canvas");
    layer.width = c.width;
    layer.height = c.height;
    const ctx = layer.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const hi = m.plot.max === m.plot.min ? m.plot.max + 1 : m.plot.max,
      lo = m.plot.min;
    const y = (v) => 9 + ((height - 33) * (hi - v)) / (hi - lo);
    ctx.font = "11px system-ui";
    const light = prefs.theme === "light";
    const ticks = [lo, (lo + hi) / 2, hi].map((v) =>
      v !== 0 && (Math.abs(v) < 0.01 || Math.abs(v) >= 10000)
        ? v.toExponential(1).replace(".", ",")
        : Number(v.toPrecision(4)).toLocaleString("ru-RU", { maximumSignificantDigits: 4 }),
    );
    const left = 12 + Math.max(...ticks.map((v) => ctx.measureText(v).width));
    const x = (v) => left + ((width - left - 14) * v) / m.duration;
    ctx.fillStyle = light ? "#414854" : "#b4b6bd";
    ctx.strokeStyle = light ? "#d3d9df" : "#49505a";
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const value = lo + ((hi - lo) * i) / 2;
      ctx.beginPath();
      ctx.moveTo(x(0), y(value));
      ctx.lineTo(x(m.duration), y(value));
      ctx.stroke();
      ctx.fillText(ticks[i], 3, y(value) + 4);
    }
    const unit = m.plot.timeUnit ?? "с";
    const timeFactor = (m.plot.timeScale ?? 1) * (unit === "мс" ? 1e3 : unit === "мкс" ? 1e6 : 1);
    ctx.fillText("0 " + unit, x(0), height - 6);
    ctx.textAlign = "right";
    ctx.fillText(
      formatNumber(m.duration * timeFactor, timeFactor < 0.1 ? 4 : 2) + " " + unit,
      x(m.duration),
      height - 6,
    );
    ctx.textAlign = "left";
    const colors = light ? ["#006994", "#b34900"] : ["#66dbff", "#ff9b55"];
    const curves = colors.slice(0, current === "free-fall" ? 2 : 1);
    const samples = Array.from({ length: 101 }, (_, i) => m.at((m.duration * i) / 100));
    for (let n = 0; n < curves.length; n++) {
      ctx.beginPath();
      ctx.strokeStyle = curves[n];
      ctx.lineWidth = 2;
      for (let i = 0; i <= 100; i++) {
        const u = (m.duration * i) / 100;
        const xx = x(u),
          yy = y(samples[i][n]);
        if (!i) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    }
    chart = { model: m, width, height, ratio, theme: prefs.theme, layer, x, y, curves };
  }
  base.setTransform(1, 0, 0, 1, 0, 0);
  base.clearRect(0, 0, c.width, c.height);
  base.drawImage(chart.layer, 0, 0);
  base.setTransform(ratio, 0, 0, ratio, 0, 0);
  const values = m.at(t);
  for (const [n, color] of chart.curves.entries()) {
    base.fillStyle = color;
    base.beginPath();
    base.arc(chart.x(t), chart.y(values[n]), 4, 0, Math.PI * 2);
    base.fill();
  }
}
new ResizeObserver(plot).observe($("plot"));
function save() {
  const run = lastRun,
    version = sequence;
  if (!run) return;
  const payload = JSON.stringify({ experiment: run.experiment, parameters: run.parameters });
  const task = pendingWrites.then(() =>
    api("/api/runs", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload }),
  );
  pendingWrites = task.catch(() => null);
  task.then(
    () => {
      if (version === sequence && !$("experiment").hidden)
        $("save-status").textContent = "Результат есть в истории.";
    },
    () => {
      if (version === sequence && !$("experiment").hidden) {
        const status = $("save-status");
        status.textContent = "Не удалось сохранить. ";
        status.append(button("Повторить сохранение", save));
      }
    },
  );
}

async function history() {
  section("history");
  const view = viewRevision,
    d = $("entries");
  d.textContent = "Загружаем историю…";
  try {
    await pendingWrites;
    const records = await api("/api/runs");
    if (view !== viewRevision) return;
    d.replaceChildren();
    if (!records.length) {
      d.append(el("p", "intro", "Пока пусто. Запусти и закончи любой опыт."));
      return;
    }
    for (const row of records) {
      if (!Object.hasOwn(specs, row.experiment)) continue;
      const card = el("article", "entry"),
        date = el("time", "", new Date(row.createdAt).toLocaleString("ru-RU"));
      date.dateTime = row.createdAt;
      const spec = specs[row.experiment];
      const fields = conditions(row.parameters, spec);
      const summary = resultFields(row, spec)
        .filter(([, v]) => v !== "—")
        .slice(0, 3)
        .map(([label, value]) => label + ": " + value)
        .join(" · ");
      const actions = el("div", "entry-actions");
      actions.append(
        button("Повторить", () => open(row.experiment, row.parameters), "primary"),
        button("Сравнить", () => {
          const same2 = records.filter((r) => r.experiment === row.experiment);
          if (same2.length < 2) modal("Сравнение", "Нужны два результата одного опыта.");
          else workflows.openCompare([row, ...same2.filter((x) => x.id !== row.id)]);
        }),
        button("Удалить", () =>
          modal("Удалить опыт?", specs[row.experiment].name + " · " + date.textContent, async () => {
            const extra = $("modal-extra"),
              confirm = extra.querySelector("button");
            if (confirm) confirm.disabled = true;
            try {
              await api("/api/runs/" + row.id, { method: "DELETE" });
              if (confirm?.isConnected && $("dialog").open) $("dialog").close();
              if (view === viewRevision) history();
            } catch {
              if (confirm?.isConnected && $("dialog").open) {
                $("modal-body").textContent = "Не удалось удалить запись. Попробуй ещё раз.";
                confirm.disabled = false;
              }
            }
          }),
        ),
      );
      card.append(
        date,
        el("h2", "", specs[row.experiment].name),
        el("p", "", fields),
        el("p", "record-result", summary),
        actions,
      );
      d.append(card);
    }
  } catch {
    if (view === viewRevision) {
      d.textContent = "Не удалось загрузить историю. ";
      d.append(button("Попробовать снова", history));
    }
  }
}
function modal(title, message2, action2) {
  $("modal-title").textContent = title;
  $("modal-body").textContent = message2;
  $("modal-extra").replaceChildren(...(action2 ? [button("Удалить запись", action2, "primary")] : []));
  if (!$("dialog").open) $("dialog").showModal();
}
catalog();
const launchURL = new URL(location.href);
const requestedExperiment = launchURL.searchParams.get("experiment");
if (!location.hash && Object.hasOwn(specs, requestedExperiment)) {
  open(requestedExperiment);
  launchURL.searchParams.delete("experiment");
  window.history.replaceState(null, "", launchURL);
}
orbit.restart(prefs.motion);
import("./scene.js?v=stand2")
  .then(({ makeScene: createScene }) => {
    sceneApi = createScene($("view"));
    $("scene-mode").hidden = !sceneApi.isSoftware;
    applyPrefs();
    if (m && !$("experiment").hidden) redraw();
  })
  .catch(() => {
    $("view").replaceChildren(
      el("div", "fallback", "3D-сцена недоступна. Опыт и график продолжают работать."),
    );
    $("camera").disabled = true;
  });
