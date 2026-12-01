/**
 * cron-explain — parser, explicador em português e cálculo das próximas
 * execuções de expressões cron (5 campos).
 *
 * Formato: minuto hora dia-do-mês mês dia-da-semana
 * Exemplo: "0 9 * * 1-5" (dias úteis às 09:00)
 *
 * Sem dependências.
 */

export interface CronFields {
  minute: Set<number>;
  hour: Set<number>;
  dayOfMonth: Set<number>;
  month: Set<number>;
  dayOfWeek: Set<number>;
  dayOfMonthRestricted: boolean;
  dayOfWeekRestricted: boolean;
}

const MONTH_NAMES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

const DOW_SINGULAR = [
  "domingo", "segunda-feira", "terça-feira", "quarta-feira",
  "quinta-feira", "sexta-feira", "sábado",
];

const DOW_PHRASE = [
  "aos domingos", "às segundas-feiras", "às terças-feiras", "às quartas-feiras",
  "às quintas-feiras", "às sextas-feiras", "aos sábados",
];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function parseField(
  field: string,
  min: number,
  max: number,
  name: string,
  normalize?: (n: number) => number
): Set<number> {
  const result = new Set<number>();

  const add = (value: number): void => {
    if (!Number.isInteger(value) || value < min || value > max) {
      throw new Error(`Campo "${name}" fora do intervalo ${min}-${max}: ${value}`);
    }
    result.add(normalize ? normalize(value) : value);
  };

  for (const rawPart of field.split(",")) {
    const part = rawPart.trim();
    if (!part) throw new Error(`Campo "${name}" contém um item vazio`);

    if (part === "*") {
      for (let i = min; i <= max; i++) add(i);
      continue;
    }

    let m = part.match(/^\*\/(\d+)$/);
    if (m) {
      const step = Number(m[1]);
      if (step <= 0) throw new Error(`Passo inválido em "${name}": ${step}`);
      for (let i = min; i <= max; i += step) add(i);
      continue;
    }

    m = part.match(/^(\d+)-(\d+)(?:\/(\d+))?$/);
    if (m) {
      const start = Number(m[1]);
      const end = Number(m[2]);
      const step = m[3] ? Number(m[3]) : 1;
      if (start > end) throw new Error(`Intervalo inválido em "${name}": ${start}-${end}`);
      if (step <= 0) throw new Error(`Passo inválido em "${name}": ${step}`);
      for (let i = start; i <= end; i += step) add(i);
      continue;
    }

    m = part.match(/^(\d+)$/);
    if (m) {
      add(Number(m[1]));
      continue;
    }

    throw new Error(`Item inválido no campo "${name}": "${part}"`);
  }

  if (result.size === 0) throw new Error(`Campo "${name}" não produziu valores`);
  return result;
}

/** Faz o parse de uma expressão cron de 5 campos. */
export function parseCron(expression: string): CronFields {
  const fields = String(expression ?? "").trim().split(/\s+/);
  if (fields.length !== 5) {
    throw new Error(
      `Expressão cron deve ter 5 campos, recebeu ${fields.length}: "${expression}"`
    );
  }

  const [minute, hour, dayOfMonth, month, dayOfWeek] = fields;

  return {
    minute: parseField(minute, 0, 59, "minuto"),
    hour: parseField(hour, 0, 23, "hora"),
    dayOfMonth: parseField(dayOfMonth, 1, 31, "dia do mês"),
    month: parseField(month, 1, 12, "mês"),
    // 7 também representa domingo; normalizamos para 0.
    dayOfWeek: parseField(dayOfWeek, 0, 7, "dia da semana", (n) => (n === 7 ? 0 : n)),
    dayOfMonthRestricted: dayOfMonth.trim() !== "*",
    dayOfWeekRestricted: dayOfWeek.trim() !== "*",
  };
}

/** Verifica se uma expressão cron é válida. */
export function isValidCron(expression: string): boolean {
  try {
    parseCron(expression);
    return true;
  } catch {
    return false;
  }
}

function isFull(set: Set<number>, min: number, max: number): boolean {
  if (set.size !== max - min + 1) return false;
  for (let i = min; i <= max; i++) if (!set.has(i)) return false;
  return true;
}

function sorted(set: Set<number>): number[] {
  return [...set].sort((a, b) => a - b);
}

function isConsecutive(values: number[]): boolean {
  if (values.length < 2) return false;
  for (let i = 1; i < values.length; i++) {
    if (values[i] !== values[i - 1] + 1) return false;
  }
  return true;
}

function uniformStep(values: number[], min: number): number | null {
  if (values.length < 2) return null;
  if (values[0] !== min) return null;
  const step = values[1] - values[0];
  for (let i = 2; i < values.length; i++) {
    if (values[i] - values[i - 1] !== step) return null;
  }
  return step;
}

function listNumbers(values: number[]): string {
  const v = [...values].sort((a, b) => a - b);
  if (v.length === 1) return String(v[0]);
  return v.slice(0, -1).join(", ") + " e " + v[v.length - 1];
}

function describeHours(hour: Set<number>): string {
  const hours = sorted(hour);
  if (hours.length === 1) return `às ${pad(hours[0])}h`;
  if (isConsecutive(hours)) {
    return `das ${pad(hours[0])}h às ${pad(hours[hours.length - 1])}h`;
  }
  return `às ${hours.map((h) => `${pad(h)}h`).join(", ")}`;
}

function describeTime(f: CronFields): string {
  const minFull = isFull(f.minute, 0, 59);
  const hourFull = isFull(f.hour, 0, 23);

  if (minFull && hourFull) return "a cada minuto";

  if (hourFull) {
    const step = uniformStep(sorted(f.minute), 0);
    if (step) return `a cada ${step} minutos`;
    if (f.minute.size === 1) {
      const m = sorted(f.minute)[0];
      return m === 0 ? "a cada hora" : `a cada hora, no minuto ${pad(m)}`;
    }
    return `a cada hora, nos minutos ${listNumbers(sorted(f.minute))}`;
  }

  if (minFull) {
    return `a cada minuto durante ${describeHours(f.hour)}`;
  }

  const step = uniformStep(sorted(f.minute), 0);
  if (step) {
    return `a cada ${step} minutos durante ${describeHours(f.hour)}`;
  }

  if (f.minute.size === 1) {
    const m = sorted(f.minute)[0];
    return `às ${sorted(f.hour).map((h) => `${pad(h)}:${pad(m)}`).join(", ")}`;
  }

  return `nos minutos ${listNumbers(sorted(f.minute))} durante ${describeHours(f.hour)}`;
}

function describeDayOfMonth(f: CronFields): string | null {
  if (isFull(f.dayOfMonth, 1, 31)) return null;
  const days = sorted(f.dayOfMonth);
  return days.length === 1 ? `no dia ${days[0]}` : `nos dias ${listNumbers(days)}`;
}

function describeMonth(f: CronFields): string | null {
  if (isFull(f.month, 1, 12)) return null;
  const months = sorted(f.month);
  if (months.length === 1) return `de ${MONTH_NAMES[months[0] - 1]}`;
  if (isConsecutive(months)) {
    return `de ${MONTH_NAMES[months[0] - 1]} a ${MONTH_NAMES[months[months.length - 1] - 1]}`;
  }
  return `de ${months.map((m) => MONTH_NAMES[m - 1]).join(", ")}`;
}

function describeDayOfWeek(f: CronFields): string | null {
  if (isFull(f.dayOfWeek, 0, 6)) return null;
  const dows = sorted(f.dayOfWeek);
  if (dows.length === 1) return DOW_PHRASE[dows[0]];
  if (isConsecutive(dows)) {
    return `de ${DOW_SINGULAR[dows[0]]} a ${DOW_SINGULAR[dows[dows.length - 1]]}`;
  }
  return `às ${dows.map((d) => DOW_SINGULAR[d]).join(", ")}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Explica uma expressão cron em português. */
export function explainCron(expression: string): string {
  const f = parseCron(expression);

  const dom = describeDayOfMonth(f);
  const month = describeMonth(f);
  const dow = describeDayOfWeek(f);

  const dayParts: string[] = [];
  if (dom) {
    dayParts.push(month ? dom : `${dom} de cada mês`);
  }
  if (month) dayParts.push(month);
  if (dow) dayParts.push(dow);

  let dayPhrase = dayParts.join(" ");
  if (!dayPhrase) dayPhrase = "todos os dias";

  const time = describeTime(f);

  let sentence: string;
  if (time.startsWith("a cada")) {
    sentence = `${capitalize(time)}, ${dayPhrase}`;
  } else {
    sentence = `${capitalize(dayPhrase)} ${time}`;
  }

  return sentence + ".";
}

function matches(f: CronFields, date: Date): boolean {
  if (!f.minute.has(date.getMinutes())) return false;
  if (!f.hour.has(date.getHours())) return false;
  if (!f.month.has(date.getMonth() + 1)) return false;

  const dom = f.dayOfMonth.has(date.getDate());
  const dow = f.dayOfWeek.has(date.getDay());

  if (f.dayOfMonthRestricted && f.dayOfWeekRestricted) {
    return dom || dow; // semântica padrão: OU quando ambos restritos
  }
  if (f.dayOfMonthRestricted) return dom;
  if (f.dayOfWeekRestricted) return dow;
  return true;
}

/**
 * Calcula as próximas `count` execuções de uma expressão cron.
 *
 * @param expression Expressão cron de 5 campos.
 * @param count Quantidade de execuções (padrão: 5).
 * @param from Data de referência (padrão: agora).
 */
export function nextRuns(expression: string, count = 5, from: Date = new Date()): Date[] {
  const f = parseCron(expression);
  if (count <= 0) return [];

  const runs: Date[] = [];
  const cursor = new Date(from.getTime());
  cursor.setSeconds(0, 0);
  cursor.setMinutes(cursor.getMinutes() + 1);

  // Limite de segurança: ~5 anos em minutos.
  const MAX_ITERATIONS = 366 * 24 * 60 * 5;

  for (let i = 0; i < MAX_ITERATIONS && runs.length < count; i++) {
    if (matches(f, cursor)) runs.push(new Date(cursor.getTime()));
    cursor.setMinutes(cursor.getMinutes() + 1);
  }

  return runs;
}
