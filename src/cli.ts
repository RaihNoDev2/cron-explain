#!/usr/bin/env node
import { explainCron, nextRuns, isValidCron } from "./index.js";

const VERSION = "1.0.0";

function printHelp(): void {
  console.log(
    [
      "",
      "cron-explain — explica expressões cron e mostra as próximas execuções",
      "",
      "Uso:",
      '  cron-explain "0 9 * * 1-5"',
      '  cron-explain "*/15 * * * *" --runs 3',
      "",
      "Opções:",
      "  -n, --runs <n>  Mostra as próximas n execuções (padrão: 0)",
      "  -h, --help      Mostra esta ajuda",
      "  -v, --version   Mostra a versão",
      "",
      "Exemplo:",
      '  cron-explain "0 0 1 * *" --runs 3',
      "",
    ].join("\n")
  );
}

function main(): void {
  const argv = process.argv.slice(2);

  if (argv.length === 0 || argv.includes("-h") || argv.includes("--help")) {
    printHelp();
    return;
  }
  if (argv.includes("-v") || argv.includes("--version")) {
    console.log(VERSION);
    return;
  }

  let expression: string | undefined;
  let runs = 0;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-n" || arg === "--runs") {
      runs = Number(argv[++i] ?? 0);
      continue;
    }
    if (!arg.startsWith("-") && expression === undefined) {
      expression = arg;
    }
  }

  if (!expression) {
    console.error("Erro: informe uma expressão cron.");
    process.exit(1);
  }

  if (!isValidCron(expression)) {
    console.error(`Expressão cron inválida: "${expression}"`);
    process.exit(1);
  }

  console.log("");
  console.log(`Expressão: ${expression}`);
  console.log(`Descrição: ${explainCron(expression)}`);

  if (runs > 0) {
    const dates = nextRuns(expression, runs);
    console.log("");
    console.log(`Próximas ${dates.length} execução(ões):`);
    for (const d of dates) {
      console.log(`  • ${d.toLocaleString("pt-BR")}`);
    }
  }
  console.log("");
}

main();
