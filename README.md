# Medic LK

Личный кабинет врача и админ-панель для лаборатории хирургических шаблонов.

## Что изменено относительно исходного ТЗ

Исходное ТЗ опиралось на `Supabase` и `Vercel`. Для текущей реализации стек адаптирован под обычную ВМ с запуском через `docker-compose`:

- `Vercel` исключён. Приложение запускается в контейнере `app`.
- `Supabase PostgreSQL` заменён на обычный `PostgreSQL` в контейнере `db`.
- `Supabase Auth` заменён на внутреннюю email/password авторизацию через `users.password_hash` и подписанную cookie-сессию.
- `Supabase Storage` заменён на локальное файловое хранилище в `storage/uploads`, которое монтируется как volume в `docker-compose`.
- Для приглашений врача используется invite-token. Если позже понадобится SMTP, его можно включить через `.env`.

## Базовый стек

- `Next.js 14` App Router
- `TypeScript`
- `Tailwind CSS`
- `Prisma` + `PostgreSQL`
- `react-hook-form` + `zod`
- `Zustand`

## Запуск

1. Скопировать `.env.example` в `.env`.
2. При необходимости поменять порты в `.env`:
   - `APP_PORT="3001"`
   - `POSTGRES_PORT="5433"`
   - `DATABASE_URL="postgresql://medic:medic@localhost:5433/medic_lk?schema=public"`
   - `FRONTEND_URL="http://localhost:3001"`
   - `APP_URL="http://localhost:3001"`
3. Установить зависимости: `npm install`
4. Сгенерировать Prisma Client: `npm run db:generate`
5. Поднять БД: `docker compose up -d db`
6. Применить миграции: `npm run db:migrate`
7. Засеять тестовые данные: `npm run db:seed`
8. Запустить приложение: `npm run dev`

Или целиком через контейнеры:

```bash
docker compose up --build
```

По умолчанию проект теперь использует:

- приложение: `http://localhost:3001`
- PostgreSQL на хосте: `localhost:5433`

Если frontend и backend у вас разведены по разным доменам или портам, укажите публичный адрес интерфейса в `FRONTEND_URL`. Именно он используется в invite/reset ссылках для пользователя.

Если эти порты тоже заняты, просто поменяйте `APP_PORT`, `POSTGRES_PORT`, а также `DATABASE_URL` и `FRONTEND_URL`/`APP_URL` в `.env`.

## Что уже заложено

- базовая схема БД под врачей, клиники, пациентов и заказы;
- внутренняя аутентификация для роли `admin` и `client`;
- каркас приложения, кабинета и админки;
- подготовка под локальную загрузку файлов и запуск на обычной ВМ.

## Что важно для дальнейшей реализации

- восстановление пароля и реальная отправка писем потребуют SMTP;
- история смены статусов вынесена в отдельную таблицу, а не вычисляется только по `updated_at`;
- `tenant_id` сохранён в модели сразу, как было указано в ТЗ.
