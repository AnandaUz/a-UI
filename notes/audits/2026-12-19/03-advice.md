> **Инструкция для агента:**
> - Если пункт реализован, он удаляется из файла.
> - Если в файле не осталось ни одного пункта, файл удаляется (если папка `YYYY-MM-DD/` опустела — удаляется и папка).

# Улучшения и оптимизации (`03-advice`)

- [ ] `[P3][M]` `package.json`: подключить `vitest` + `happy-dom` (или `jsdom`) и добавить базовые unit/DOM-тесты для `c-stepper`, `c-number-field` и `c-color-picker` (клампинг, `step`, `precision`, `setFromHex`, события `input`/`change`), чтобы работали скиллы `/a-create-test` и `/a-fix-bug` (TDD).
- [ ] `[P3][S]` `src/components/c-color-picker/c-color-picker.ts`: добавить `alpha` слайдер или явно задокументировать, что `a` поддерживается только через `value`/`color` API (в UI сейчас только H/S/V и Hex8).
- [ ] `[P3][S]` `src/components/c-color-picker/c-color-picker.ts`: добавить `aria-label` / `role="slider"` для колеса и слайдера яркости (базовая доступность, как в `c-stepper` и `c-number-field`).
