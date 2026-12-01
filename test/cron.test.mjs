import test from "node:test";
import assert from "node:assert/strict";
import { parseCron, isValidCron, explainCron, nextRuns } from "../dist/index.js";

test("parseCron interpreta campos", () => {
  const f = parseCron("*/15 9-17 * * 1-5");
  assert.deepEqual([...f.minute].sort((a, b) => a - b), [0, 15, 30, 45]);
  assert.deepEqual([...f.hour].sort((a, b) => a - b), [9, 10, 11, 12, 13, 14, 15, 16, 17]);
  assert.equal(f.dayOfMonth.size, 31);
  assert.equal(f.month.size, 12);
  assert.deepEqual([...f.dayOfWeek].sort((a, b) => a - b), [1, 2, 3, 4, 5]);
  assert.equal(f.dayOfWeekRestricted, true);
  assert.equal(f.dayOfMonthRestricted, false);
});

test("dia da semana 7 vira 0 (domingo)", () => {
  const f = parseCron("0 0 * * 7");
  assert.equal(f.dayOfWeek.has(0), true);
});

test("isValidCron", () => {
  assert.equal(isValidCron("* * * * *"), true);
  assert.equal(isValidCron("0 9 * * 1-5"), true);
  assert.equal(isValidCron("60 * * * *"), false);
  assert.equal(isValidCron("* * * *"), false);
  assert.equal(isValidCron("abc * * * *"), false);
});

test("explainCron casos comuns", () => {
  assert.equal(explainCron("* * * * *"), "A cada minuto, todos os dias.");
  assert.equal(explainCron("*/15 * * * *"), "A cada 15 minutos, todos os dias.");
  assert.equal(explainCron("0 * * * *"), "A cada hora, todos os dias.");
  assert.equal(explainCron("0 9 * * *"), "Todos os dias às 09:00.");
  assert.equal(
    explainCron("0 9 * * 1-5"),
    "De segunda-feira a sexta-feira às 09:00."
  );
  assert.equal(explainCron("0 0 1 * *"), "No dia 1 de cada mês às 00:00.");
  assert.equal(explainCron("0 0 * * 0"), "Aos domingos às 00:00.");
  assert.equal(explainCron("0 12 1 1 *"), "No dia 1 de janeiro às 12:00.");
});

test("nextRuns de */15 gera minutos corretos", () => {
  const from = new Date(2026, 0, 1, 10, 0, 0); // 01/01/2026 10:00
  const runs = nextRuns("*/15 * * * *", 4, from);
  assert.equal(runs.length, 4);
  assert.deepEqual(
    runs.map((d) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`),
    ["10:15", "10:30", "10:45", "11:00"]
  );
});

test("nextRuns diário às 09:00", () => {
  const from = new Date(2026, 0, 1, 10, 0, 0);
  const runs = nextRuns("0 9 * * *", 2, from);
  assert.equal(runs.length, 2);
  assert.equal(runs[0].getDate(), 2); // próximo dia
  assert.equal(runs[0].getHours(), 9);
  assert.equal(runs[0].getMinutes(), 0);
});

test("nextRuns de dia 1 do mês", () => {
  const from = new Date(2026, 0, 15, 0, 0, 0); // 15/jan
  const runs = nextRuns("0 0 1 * *", 2, from);
  assert.equal(runs.length, 2);
  assert.equal(runs[0].getMonth(), 1); // fevereiro
  assert.equal(runs[0].getDate(), 1);
});

test("nextRuns respeita dia da semana (segunda)", () => {
  // 01/01/2026 é quinta-feira
  const from = new Date(2026, 0, 1, 0, 0, 0);
  const runs = nextRuns("0 0 * * 1", 1, from);
  assert.equal(runs[0].getDay(), 1); // segunda
  assert.equal(runs[0].getDate(), 5); // 05/01/2026
});
