# a-ui

Общая библиотека переиспользуемых Web Components (Custom Elements) для проектов.

## Структура и экспорты

- `src/index.ts` — корневая точка входа (`.` в `package.json`)
- `src/components/c-stepper/` — числовой степпер (`./c-stepper`)
- `src/components/c-number-field/` — числовое поле (`./c-number-field`)
- `src/components/c-color-picker/` — палитра выбора цвета (`./c-color-picker`). Примечание: в UI представлены только контролы H/S/V и поле Hex8; альфа-канал (`a`) поддерживается только программно через `value` / `color` API (`#RRGGBBAA`).
- `src/components/c-button-group/` — группа переключаемых кнопок (`./c-button-group`).
- `src/components/c-graphs/` — интерактивный SVG-график с панорамированием, зумом, касательной и LOESS-сглаживанием (`./c-graphs`, экспорт `CGraphs`, `GraphData`, `loess`, `calculateTangent`).

## Подключение в проект

> **Важно (требования к сборщику):** пакет экспортирует сырые `.ts`-файлы с Vite-специфичными импортами (`?raw`, `?inline`) и `.scss`-стилями. Проект-потребитель должен использовать **Vite** (с установленным `sass`). Команда `npm run build` в самом репозитории собирает только демонстрационный playground в `dist/`, а не отдельный library-бандл.

1. **Зависимость в `package.json`:**
   ```json
   "dependencies": {
     "a-ui": "github:AnandaUz/a-UI"
   }
   ```
2. **Локальная разработка:** подключите пакет через `npm link`, чтобы правки в `A:\a-ui` сразу подхватывались в проекте-потребителе.
3. **Обновление для прода / CI:** зафиксируйте изменения в `a-ui` (`git commit` и `git push`), затем в проекте-потребителе выполните `npm update a-ui`.

## Встраивание в компоненты

1. **Регистрация Custom Element** — в TS-файле родительского компонента подключите нужный модуль точечно (без импорта всей библиотеки):
   ```ts
   import "a-ui/c-stepper";
   ```
2. **Типизация** — импортируйте класс элемента и типы событий через `import type`:
   ```ts
   import type { CStepper, StepperChangeEventDetail } from "a-ui/c-stepper";
   ```
3. **HTML-разметка** — вставьте тег компонента в шаблон:
   ```html
   <c-stepper class="my-stepper" min="0" max="100" value="10"></c-stepper>
   ```
4. **События и доступ из TS** — получайте элемент через `querySelector<CStepper>(".my-stepper")` и подписывайтесь на `input` / `change` (`bubbles: true, composed: true`), читая `event.detail` или `element.value`.
5. **Стилизация** — внешнюю геометрию задавайте на самом теге, а внутренние узлы Shadow DOM стилизуйте через `::part(...)` (например, `c-stepper::part(btn)`).
