# AGENTS.md

Монорепозиторий «Календарь звонков»: три npm-пакета (корень, `backend/`, `frontend/`). Версии инструментов и задачи описаны в `mise.toml`.

## Правила работы

- Общайся с пользователем на русском языке.
- Перед изменением кода изучи задачу и предложи план. Меняй файлы только после явного согласования.
- Ревью, коммиты и push выполняет пользователь. Не коммить и не пушь. PR не создавай и не изменяй.
- С GitHub Issues учебного репозитория `MozgovoyAA/ai-for-developers-project-386` можно работать (создавать, редактировать и закрывать задачи, публиковать комментарии, назначать исполнителя, создавать метки, дочерние задачи и зависимости) только после явного согласования с пользователем; согласование можно запросить на согласованный набор действий целиком.
- Остальной удалённый репозиторий не изменяй: ветки, PR, релизы, настройки GitHub. Issues других репозиториев не изменяй.

## Структура

- `backend/`: Hono на Node.js. `src/app.ts` (приложение, default export), `src/server.ts` (`startServer(port)`), `src/index.ts` (точка входа, порт из `PORT`, по умолчанию 3000).
- `frontend/`: React + Vite + Mantine. Корневой компонент и `MantineProvider` в `src/App.tsx`.
- Корень: общие инструменты (линтер, форматтер, commitlint, hk, mise).
- `task/`: учебные материалы курса, не часть приложения. Git и линтеры его игнорируют.
- `.github/workflows/hexlet-check.yml`: файл курса, не редактировать и не переименовывать. Наш CI: `ci.yml`.

## Команды

- `mise run install`: `npm ci` в корне, `frontend/` и `backend/`. Запускать после клонирования или смены зависимостей, не перед каждой проверкой.
- `mise run check`: все проверки, как в CI и pre-push. Задачи `lint`, `lint:actions`, `format:check`, `build`, `test` независимы, поэтому mise запускает их параллельно (до лимита `jobs`). `check` завершается, когда все они прошли.
- Отдельно: `mise run lint`, `mise run lint:actions`, `mise run format:check`, `mise run build`, `mise run test`.
- Один файл тестов: `npm test --prefix backend -- server.test`.
- Форматирование: `npm run format` записывает файлы, затем `mise run format:check`.
- Dev-серверы: `mise daemons start`, затем `mise daemons status`, `mise daemons logs backend` (или `frontend`), `mise daemons stop`. Не запускай `npm run dev` вручную.
- Маршруты Hono без запуска сервера: `cd backend && npx --no-install hono routes src/app.ts`.

## Git-хуки (hk)

- Хуки регистрируются в git config, а не в `.git/hooks`. После клонирования выполни `mise exec -- hk install`.
- `pre-commit`: проверка staged-файлов без исправлений и без `git add`. `commit-msg`: commitlint. `pre-push`: `mise run check`.
- Проверить хуки без коммита: `mise exec -- hk run pre-commit --all`.

## Особенности проекта

- Oxlint запускается с `--deny-warnings`: предупреждения блокируют так же, как ошибки.
- React-правила линтера применяются только к `frontend/` (см. `.oxlintrc.json`).
- Backend ESM: относительные импорты с расширением `.js`. `frontend/postcss.config.cjs` остаётся `.cjs`.
- Тесты backend поднимают реальный сервер на порту 0 (`startServer(0)`).
- Коммиты: Conventional Commits, описание на английском (`feat: add call types list (#8)`). Коммит реализации ссылается на тикет, который закрывает. В CI формат коммитов пока не проверяется.
- CI (`ci.yml`) запускается на push во все ветки: `mise run install`, затем `mise run check`.
- `[settings] experimental = true` в `mise.toml` нужен для `[daemons]`.
- Vite слушает `127.0.0.1` со `strictPort`. Не возвращай `localhost`: на macOS он резолвится в `::1`, и `mise daemons start` зависает.
- После `mise daemons stop` может остаться супервизор pitchfork. Это ожидаемо.

## Agent skills

### Issue tracker

Задачи и спецификации хранятся в GitHub Issues репозитория `MozgovoyAA/ai-for-developers-project-386`. См. `docs/agents/issue-tracker.md`.

### Triage labels

Стандартные метки triage: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. См. `docs/agents/triage-labels.md`.

### Domain docs

Один контекст (`single-context`): словарь `GLOSSARY.md` и решения `docs/adr/` в корне репозитория. См. `docs/agents/domain.md`.
