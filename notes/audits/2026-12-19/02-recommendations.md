> **Инструкция для агента:**
> - Если пункт реализован, он удаляется из файла.
> - Если в файле не осталось ни одного пункта, файл удаляется (если папка `YYYY-MM-DD/` опустела — удаляется и папка).

# Архитектурный долг и рекомендации (`02-recommendations`)

- [ ] `[P2][M]` `src/components/c-stepper/c-stepper.ts`, `src/components/c-number-field/c-number-field.ts`: вынести дублирующуюся логику автоповтора кнопок (`setupRepeatButton`/`stopRepeat`) и pointer-скраббинга (`setupScrub` с `window` слушателями и Shift/Alt модификаторами) в общие хелперы в `src/utils/`.
- [ ] `[P2][S]` `src/components/c-color-picker/c-color-picker.ts`: добавить геттер/сеттер `value` (синхронизированный с атрибутом `value` и `getHex()`/`setFromHex()`) и поддержку `disabled` для консистентности API со всеми компонентами библиотеки.
- [ ] `[P2][S]` `src/components/c-stepper/c-stepper.ts`, `src/components/c-number-field/c-number-field.ts`: в `updateLabel()` очищать `slot.textContent` / `labelEl.textContent` при сбросе `label` в пустую строку `""` (сейчас `if (this._label)` оставляет старый текст).
- [ ] `[P2][S]` `src/components/c-color-picker/c-color-picker.ts`: в `disconnectedCallback()` очищать активные состояния перетаскивания (`isDraggingWheel`, `isDraggingSlider`, `activeFieldDrag`), если элемент удалён из DOM во время drag.
- [ ] `[P2][M]` `package.json`: настроить library-сборку или явно задокументировать в `README.md`, что пакет экспортирует сырые `.ts` с Vite-импортами (`?raw`/`?inline`) и требует Vite у потребителя (сейчас `vite build` собирает только playground в `dist/`).
