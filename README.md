<div align="center">

# cron-explain

**Parser, explicador em português e cálculo das próximas execuções de expressões cron. Sem dependências.**

[![CI](https://img.shields.io/github/actions/workflow/status/RaihNoDev2/cron-explain/ci.yml?style=for-the-badge&labelColor=0D1117&logo=github)](../../actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-DC5368?style=for-the-badge&labelColor=0D1117)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white&labelColor=0D1117)](https://www.typescriptlang.org)
[![Zero deps](https://img.shields.io/badge/dependencies-0-9F3047?style=for-the-badge&labelColor=0D1117)](#)
[![Tests](https://img.shields.io/badge/tests-8%20passing-9F3047?style=for-the-badge&labelColor=0D1117)](#)

</div>

---

## ✨ O que faz

- 🔍 **Faz o parse** de expressões cron de 5 campos (`*`, listas, intervalos, passos)
- 🗣️ **Explica em português**: `"0 9 * * 1-5"` → *"De segunda-feira a sexta-feira às 09:00."*
- ⏰ **Calcula as próximas execuções** com precisão
- ✅ Valida expressões (`isValidCron`)
- 🇧🇷 Trata `7` como domingo e nomes de meses/dias em português
- 🪶 **Zero dependências**

## 📦 Instalação

```bash
npm install @raihnodev/cron-explain
```

## 🚀 Uso

```ts
import { parseCron, explainCron, nextRuns, isValidCron } from "@raihnodev/cron-explain";

explainCron("* * * * *");       // "A cada minuto, todos os dias."
explainCron("*/15 * * * *");    // "A cada 15 minutos, todos os dias."
explainCron("0 * * * *");       // "A cada hora, todos os dias."
explainCron("0 9 * * 1-5");     // "De segunda-feira a sexta-feira às 09:00."
explainCron("0 0 1 * *");       // "No dia 1 de cada mês às 00:00."
explainCron("0 12 1 1 *");      // "No dia 1 de janeiro às 12:00."

isValidCron("60 * * * *");      // false

const dates = nextRuns("*/15 * * * *", 3);
// [Date, Date, Date]
```

## 🖥️ CLI

```bash
npx @raihnodev/cron-explain "0 9 * * 1-5" --runs 3
```

Saída:

```
Expressão: 0 9 * * 1-5
Descrição: De segunda-feira a sexta-feira às 09:00.

Próximas 3 execução(ões):
  • 02/12/2026 09:00:00
  • 03/12/2026 09:00:00
  • 04/12/2026 09:00:00
```

## 🧩 Sintaxe suportada

| Símbolo | Significado | Exemplo |
|---------|-------------|---------|
| `*` | Qualquer valor | `* * * * *` |
| `*/n` | A cada n | `*/15 * * * *` |
| `a-b` | Intervalo | `1-5` |
| `a-b/n` | Intervalo com passo | `0-30/10` |
| `a,b,c` | Lista | `0,15,30,45` |

Campos: `minuto(0-59) hora(0-23) dia(1-31) mês(1-12) dia-da-semana(0-6, 7=dom)`

## 🧪 Testes

```bash
npm install
npm test
```

## 📄 Licença

MIT © [RaihNoDev](https://github.com/RaihNoDev2)
