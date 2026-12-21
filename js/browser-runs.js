import { normalize, model } from "./physics.js?v=stand2";
async function loadWasm() {
  const response = await fetch(new URL("../vendor/sql.wasm", import.meta.url));
  if (!response.ok) throw Error("Не удалось загрузить SQLite");
  return new Uint8Array(await response.arrayBuffer());
}
let key = "runs.sqlite";
// Keep the original site path so older installations retain their history.
const dbName = "physics3d-sqlite-v1:" + new URL("../", import.meta.url).pathname;
let openStorage = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("files");
    req.onsuccess = () => {
      req.result.onversionchange = () => {
        storage = undefined;
        req.result.close();
      };
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("Хранилище занято"));
  });
let schema = `CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY AUTOINCREMENT,experiment TEXT NOT NULL,parameters TEXT NOT NULL,results TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(experiment,parameters));`;
let row = (r) => ({
  id: r.id,
  experiment: r.experiment,
  parameters: JSON.parse(r.parameters),
  results: JSON.parse(r.results),
  createdAt: r.created_at,
});
let engine;
let storage;
function sqlite() {
  return (engine ??= (async () => {
    if (!globalThis.initSqlJs) throw Error("Не удалось загрузить SQLite");
    return globalThis.initSqlJs({ wasmBinary: await loadWasm() });
  })().catch((error) => {
    engine = undefined;
    throw error;
  }));
}
function usingDb(SQL, idb, write, fn) {
  return new Promise((resolve, reject) => {
    const tx = idb.transaction("files", write ? "readwrite" : "readonly"),
      store = tx.objectStore("files");
    let value;
    tx.oncomplete = () => resolve(value);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? Error("Сохранение прервано"));
    const read = store.get(key);
    read.onsuccess = () => {
      let db;
      try {
        db = new SQL.Database(read.result);
        db.run(schema);
        value = fn(db);
        if (write) store.put(db.export(), key);
      } catch (e) {
        reject(e);
        tx.abort();
      } finally {
        db?.close();
      }
    };
  });
}
function query(db, sql, params2 = []) {
  const q = db.prepare(sql);
  try {
    q.bind(params2);
    const results = [];
    while (q.step()) results.push(q.getAsObject());
    return results;
  } finally {
    q.free();
  }
}
async function api(url, opts) {
  const method = opts?.method ?? "GET",
    del = url.match(/^\/api\/runs\/(\d{1,15})$/);
  const [SQL, idb] = await Promise.all([
    sqlite(),
    (storage ??= openStorage().catch((error) => {
      storage = undefined;
      throw error;
    })),
  ]);
  if (method === "GET" && url === "/api/runs")
    return usingDb(SQL, idb, false, (db) =>
      query(db, "SELECT * FROM runs ORDER BY id DESC LIMIT 100").map(row),
    );
  if (method === "POST" && url === "/api/runs") {
    const input = JSON.parse(opts.body),
      expr = input.experiment,
      p = normalize(expr, input.parameters);
    const params2 = JSON.stringify(p),
      res = JSON.stringify(model(expr, p).results);
    return usingDb(SQL, idb, true, (db) => {
      db.run(
        "INSERT INTO runs(experiment,parameters,results,created_at) VALUES(?,?,?,?) ON CONFLICT(experiment,parameters) DO UPDATE SET results=excluded.results,created_at=excluded.created_at WHERE runs.results<>excluded.results",
        [expr, params2, res, new Date().toISOString()],
      );
      return row(
        query(db, "SELECT * FROM runs WHERE experiment=? AND parameters=?", [expr, params2])[0],
      );
    });
  }
  if (method === "DELETE" && del)
    return usingDb(SQL, idb, true, (db) => {
      db.run("DELETE FROM runs WHERE id=?", [Number(del[1])]);
      if (!db.getRowsModified()) throw Error("Запись не найдена");
      return { ok: true };
    });
  throw Error("Нет такого адреса");
}
export { api };
