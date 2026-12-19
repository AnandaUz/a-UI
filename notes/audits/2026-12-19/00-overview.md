# Аудит проекта `a-ui` (2026-12-19)

**Общий скор:** `B-` (typecheck и сборка playground проходят, `c-number-field` и `c-stepper` хорошо структурированы, но `c-color-picker` выбивается по архитектуре и содержит баги; отсутствуют тесты и `.tasks/`).

## Проверки на момент аудита
- `npm.cmd run typecheck` (`tsc --noEmit`) — **PASS**
- `npm.cmd run build` (`vite build`) — **PASS** (собирает `playground` в `dist/`)
- Автотесты — **отсутствуют** (нет test runner и ни одного spec-файла)

## Топ-3 ключевых блокера / проблемы
1. **[P1][M] `c-color-picker` без Shadow DOM и `composed: true`**: рендерит в Light DOM (`this.innerHTML`), пропускает нативные `input`/`change` от внутренних `<input>` наружу и не пробрасывает `CustomEvent` через Shadow DOM потребителей.
2. **[P1][S] `c-color-picker` `setFromHex()` допускает `NaN` при невалидном hex**: невалидные символы длиной 3/6/8 (например `#ZZZZZZ`) приводят к `NaN` в `h/s/v` и `#NaNNaNNaNFF`.
3. **[P1][S] `c-stepper` не инициализирует `label` в `connectedCallback()` и не клампит `_value` при смене `min`/`max` через атрибуты**: атрибут `label` в HTML теряется, а `setAttribute("min"/"max")` оставляет `_value` вне диапазона.

## Статистика по критичности
| Уровень | Кол-во | Файл |
| --- | --- | --- |
| `P0` | 0 | `01-errors.md` |
| `P1` | 4 | `01-errors.md` |
| `P2` | 5 | `02-recommendations.md` |
| `P3` | 5 | `03-advice.md`, `04-agent-opt.md` |
| Инфраструктура агента | 4 | `04-agent-opt.md` |
