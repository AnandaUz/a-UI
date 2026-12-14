# Core Directives

- **Stack & TypeScript (`erasableSyntaxOnly`):** Нативные Web Components (Custom Elements), TypeScript и SCSS без фреймворков. Запрещены parameter properties в конструкторах и `enum` (использовать union types или `as const`).
- **Ротация сессий:** Завершать текущий диалог по завершении задачи, новую фичу начинать в чистом диалоге.

# Project Keywords

- `@путь/к/файлу` или `!<Класс.метод>`: переходить напрямую к файлу/методу без предварительного grep-поиска.
