# `<c-color-picker>` — Инструкция по интеграции для агента

Нативный Web Component (`CustomElement`) палитры выбора цвета (HSV + Hex8) со встроенной ячейкой-триггером и всплывающим окном.

## Регистрация и импорт

```ts
import { CColorPicker } from "a-ui"; // или side-effect: import "a-ui/c-color-picker"
```

Тег: `<c-color-picker>`. Регистрируется автоматически при импорте модуля.

## Режимы работы

1. **Всплывающее окно (по умолчанию):**
   Компонент рендерит кнопку-ячейку с текущим цветом (`part="trigger"` / `part="swatch"`). При клике открывается плавающая панель (`position: fixed`), автоматически позиционируемая под/над ячейкой в пределах viewport. Закрывается по повторному клику, клику вне компонента (`pointerdown`) или клавише `Escape`.
2. **Встроенная панель (`inline`):**
   Скрывает триггер и отображает палитру прямо в потоке документа.

## Привязка к ячейке с цветом (live-обновление)

Во время перетаскивания цветового круга, слайдера яркости или скраббинга полей `H`/`S`/`V` компонент на каждом кадре:
- Обновляет цвет встроенной ячейки (`part="swatch-color"`).
- Проставляет CSS-переменную `--c-color-picker-color` на хост-элементе в формате `#RRGGBBAA`.
- Диспатчит событие `input` (`bubbles: true, composed: true`) с `e.detail: IColorDetail`.

### Вариант 1: Встроенная ячейка (готовый свотч)
```html
<c-color-picker value="#336699FF"></c-color-picker>
```
Размер и скругление задаются через CSS-переменные:
`--c-color-picker-swatch-size` (по умолчанию `28px`), `--c-color-picker-swatch-radius` (по умолчанию `4px`).

### Вариант 2: Своя ячейка через `<slot>`
Любой элемент внутри `<c-color-picker>` становится триггером открытия и может брать живой цвет из `--c-color-picker-color`:
```html
<c-color-picker value="#FF5500">
  <div class="my-cell" style="background: var(--c-color-picker-color); width: 32px; height: 20px;"></div>
</c-color-picker>
```

### Вариант 3: Подписка на события (внешнее состояние / внешняя ячейка)
- `input` — срабатывает непрерывно при каждом движении курсора (для live-превью).
- `change` — срабатывает при фиксации цвета (отпускание мыши, Enter/blur в Hex, клавиатура).
- `e.detail` (`IColorDetail`): `{ hex, h, s, v, r, g, b, a }` (`hex` — строка `#RRGGBBAA`, `h/s/v/a` в диапазоне `0..1`, `r/g/b` в `0..255`).

## API

### Атрибуты и свойства
| Имя | Тип | По умолчанию | Описание |
| :--- | :--- | :--- | :--- |
| `value` | `string` | `"#E7E7E7FF"` | Цвет в Hex (`#RGB`, `#RRGGBB`, `#RRGGBBAA`). Геттер возвращает `#RRGGBBAA`. |
| `open` | `boolean` | `false` | Открыто ли всплывающее окно (игнорируется при `inline` или `disabled`). |
| `inline` | `boolean` | `false` | Отображать палитру встроенной без кнопки-триггера. |
| `disabled` | `boolean` | `false` | Блокирует взаимодействие и закрывает окно. |
| `color` | `IColorDetail` | — | (только JS) Геттер/сеттер объекта цвета (`hex`, `hsv`, `rgb`, `a`). |

### Методы
- `show()` / `hide()` / `toggle()` — программное управление всплывающим окном.
- `getHex(): string` — текущий цвет в `#RRGGBBAA`.
- `setFromHex(hex: string, notify = false)` — установка из Hex (при `notify = true` диспатчит `input` и `change`).

### События
- `input` — `CustomEvent<IColorDetail>` (live при кручении).
- `change` — `CustomEvent<IColorDetail>` (при фиксации).
- `open` / `close` — `CustomEvent<{ open: boolean }>` (при открытии/закрытии поповера).

### CSS Custom Properties и `::part`
- `--c-color-picker-color` — выставляется компонентом автоматически (`#RRGGBBAA`).
- `--c-color-picker-swatch-size` (`28px`), `--c-color-picker-swatch-radius` (`4px`), `--c-color-picker-z-index` (`9999`).
- Parts: `trigger`, `swatch`, `swatch-color`, `wrapper`, `top`, `wheel`, `wheel-canvas`, `wheel-cursor`, `slider`, `slider-canvas`, `slider-cursor`, `divider`, `fields`, `field`, `field-fill`, `field-label`, `field-input`, `hex-row`, `hex-label`, `hex-wrapper`, `hex-input`.

## Ограничения
- В UI нет отдельного слайдера прозрачности (`alpha`): канал `a` поддерживается через Hex8 (`#RRGGBBAA`), `value`, `color` и `setFromHex`.
- Внутри Shadow DOM нативные `input`/`change` изолируются и не протекают наружу — наружу выходят только `CustomEvent` самого компонента.
