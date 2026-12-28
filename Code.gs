/**
 * Goal Tracker — sync backend.
 * Paste this into Extensions → Apps Script of a Google Sheet, then deploy as a Web app.
 * The Sheet gets two tabs:
 *   log   — one row per completed goal per day (date, goal ID, when it was logged)
 *   goals — your goal list (ID, name, icon, color, archived)
 */

// ===== CHANGE THIS to your own secret phrase. You'll type it into the app on each device. =====
const SECRET = "change-me-to-something-long";

const LOG_HEADERS = ["date", "goal", "logged"];
const GOAL_HEADERS = ["id", "name", "icon", "color", "archived"];

/** Run this once from the editor (▶ Run) to create the tabs and grant permissions. */
function setup() {
  sheet_("log", LOG_HEADERS);
  sheet_("goals", GOAL_HEADERS);
}

/** Visiting the web app URL with ?key=YOUR_SECRET shows your data — handy for checking it works. */
function doGet(e) {
  if (!e || !e.parameter || e.parameter.key !== SECRET) return json_({ ok: false, error: "Wrong key" });
  return json_(Object.assign({ ok: true }, readState_()));
}

/**
 * The app sends: { key, ops: [{date, goal, done}], goals?: [...], goalsOnlyIfEmpty?: bool }
 * and gets back the full current state: { ok, goals, log }.
 */
function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: "Bad request" });
  }
  if (req.key !== SECRET) return json_({ ok: false, error: "Wrong key" });

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000); // one device at a time
    if (Array.isArray(req.ops) && req.ops.length) applyOps_(req.ops);
    if (Array.isArray(req.goals) && req.goals.length) {
      if (!req.goalsOnlyIfEmpty || readGoals_().length === 0) writeGoals_(req.goals);
    }
    return json_(Object.assign({ ok: true }, readState_()));
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------------------

function readState_() {
  return { goals: readGoals_(), log: readLog_() };
}

function readLog_() {
  const log = {};
  rows_(sheet_("log", LOG_HEADERS)).forEach(r => {
    const d = text_(r[0]), g = text_(r[1]);
    if (!d || !g) return;
    (log[d] = log[d] || []).push(g);
  });
  return log;
}

function applyOps_(ops) {
  const sh = sheet_("log", LOG_HEADERS);
  const map = new Map();
  rows_(sh).forEach(r => {
    const d = text_(r[0]), g = text_(r[1]);
    if (d && g) map.set(d + "|" + g, [d, g, r[2]]);
  });

  const now = new Date();
  ops.forEach(op => {
    if (!op || !/^\d{4}-\d{2}-\d{2}$/.test(op.date) || !op.goal) return;
    const k = op.date + "|" + op.goal;
    if (op.done) {
      if (!map.has(k)) map.set(k, [op.date, String(op.goal), now]);
    } else {
      map.delete(k);
    }
  });

  const out = Array.from(map.values()).sort((a, b) =>
    a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);

  const old = sh.getLastRow() - 1;
  if (old > 0) sh.getRange(2, 1, old, LOG_HEADERS.length).clearContent();
  if (out.length) {
    sh.getRange(2, 1, out.length, 2).setNumberFormat("@"); // keep dates as plain text
    sh.getRange(2, 1, out.length, LOG_HEADERS.length).setValues(out);
  }
}

function readGoals_() {
  return rows_(sheet_("goals", GOAL_HEADERS))
    .filter(r => text_(r[0]))
    .map(r => ({
      id: text_(r[0]),
      name: text_(r[1]),
      icon: text_(r[2]),
      color: text_(r[3]),
      archived: r[4] === true || String(r[4]).toLowerCase() === "true"
    }));
}

function writeGoals_(goals) {
  const sh = sheet_("goals", GOAL_HEADERS);
  const old = sh.getLastRow() - 1;
  if (old > 0) sh.getRange(2, 1, old, GOAL_HEADERS.length).clearContent();
  const rows = goals
    .filter(g => g && g.id)
    .map(g => [String(g.id), String(g.name || g.id), String(g.icon || ""), String(g.color || ""), !!g.archived]);
  if (rows.length) {
    sh.getRange(2, 1, rows.length, 4).setNumberFormat("@");
    sh.getRange(2, 1, rows.length, GOAL_HEADERS.length).setValues(rows);
  }
}

function sheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
  }
  return sh;
}

function rows_(sh) {
  const n = sh.getLastRow() - 1;
  return n > 0 ? sh.getRange(2, 1, n, sh.getLastColumn()).getValues() : [];
}

// Sheets may turn "2026-12-28" into a Date; always hand back plain text.
function text_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), "yyyy-MM-dd");
  return v === null || v === undefined ? "" : String(v).trim();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
