# Medic LK

Личный кабинет врача и админ-панель для лаборатории хирургических шаблонов.

Проект адаптирован под обычную ВМ с запуском через `docker compose`. `Supabase` и `Vercel` не используются.

## Стек

- `Next.js 14` App Router
- `TypeScript`
- `Tailwind CSS`
- `Prisma` + `PostgreSQL`
- cookie-based auth через `users.password_hash`
- локальное файловое хранилище для вложений

## Структура запуска

- контейнер `app`:
  - Next.js приложение
  - при старте выполняет `prisma migrate deploy`
- контейнер `db`:
  - PostgreSQL
- файловые вложения заказов:
  - монтируются в `/app/storage`

## Требования

- Docker Engine + Docker Compose Plugin
- доступ к образам:
  - `registry.red-soft.ru/ubi8/nodejs-20:latest`
  - `registry.red-soft.ru/ubi8/postgresql-16:latest`

## Переменные окружения

1. Скопируйте шаблон:

```bash
cp .env.example .env
```

2. Заполните `.env`.

Основные переменные:

- `APP_PORT`
  - внешний порт приложения на хосте
- `POSTGRES_PORT`
  - внешний порт PostgreSQL на хосте
- `DATABASE_URL`
  - строка подключения с хоста, например для локальных команд Prisma
- `FRONTEND_URL`
  - публичный URL интерфейса, используется для invite/reset ссылок
- `APP_URL`
  - тот же публичный URL приложения
- `SESSION_SECRET`
  - длинная случайная строка
- `DEFAULT_TENANT_ID`
  - tenant по умолчанию для seed/self-registration
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`
- `SEED_CLIENT_EMAIL`, `SEED_CLIENT_PASSWORD`
- `UPLOAD_DIR`
  - путь внутри контейнера, по умолчанию `./storage/uploads`

Пример:

```env
APP_PORT="80"
POSTGRES_PORT="5433"
DATABASE_URL="postgresql://medic:medic@localhost:5433/medic_lk?schema=public"
FRONTEND_URL="http://localhost"
APP_URL="http://localhost"
SESSION_SECRET="change-me-to-a-long-random-string"
DEFAULT_TENANT_ID="11111111-1111-1111-1111-111111111111"
SEED_ADMIN_EMAIL="admin@example.com"
SEED_ADMIN_PASSWORD="ChangeMe123!"
SEED_CLIENT_EMAIL="doctor@example.com"
SEED_CLIENT_PASSWORD="ChangeMe123!"
UPLOAD_DIR="./storage/uploads"
SMTP_HOST=""
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER=""
SMTP_PASSWORD=""
SMTP_FROM="noreply@example.com"
```

## Первый запуск на ВМ

Пример каталога:

```bash
mkdir -p /opt/app
cd /opt/app
```

Скопируйте код проекта в `/opt/app`, затем:

1. Подготовьте `.env`

```bash
cp .env.example .env
```

2. Создайте каталог для файлов заказов:

```bash
mkdir -p /opt/app/storage
chown -R 1001:0 /opt/app/storage
chmod -R 775 /opt/app/storage
```

3. Если вы используете bind-mount для PostgreSQL, заранее подготовьте каталог данных.

Это нужно только если в `docker-compose.yml` включено монтирование `POSTGRES_DATA_DIR`.

```bash
mkdir -p /opt/app/data/postgres
chown -R 26:26 /opt/app/data/postgres
chmod 700 /opt/app/data/postgres
```

4. Поднимите сервисы:

```bash
docker compose up -d --build
```

5. Проверьте состояние:

```bash
docker compose ps
docker compose logs -f db
docker compose logs -f app
```

## Применение миграций

Для production используйте только:

```bash
docker compose exec app npx prisma migrate deploy
```

или:

```bash
npm run db:deploy
```

Важно:

- `npm run db:migrate` вызывает `prisma migrate dev`
- эта команда требует право создавать `shadow database`
- на production её использовать не нужно

## Сидер тестовых данных

Если контейнер `app` уже запущен:

```bash
docker compose exec app npm run db:seed
```

Если контейнер `app` ещё не поднят:

```bash
docker compose run --rm app npm run db:seed
```

Сидер:

- создаёт admin и test client пользователей
- создаёт тестовую клинику, пациента и первый заказ
- в основном идемпотентен

## Обновление приложения на сервере

### Обновить только контейнер `app`

Используйте это, если изменился только frontend/backend код приложения:

```bash
docker compose up -d app --force-recreate --no-deps --build
```

Это:

- пересоберёт только образ `app`
- не будет трогать `db`
- пересоздаст только контейнер приложения

### Обновить `app` без пересборки образа

Если изменили только `.env` или конфигурацию запуска:

```bash
docker compose up -d app --force-recreate --no-deps
```

### Обновить оба сервиса

Если менялись и `app`, и `db`, или нужно полное пересоздание:

```bash
docker compose up -d --build --force-recreate
```

### После обновления с миграцией

Если в релизе есть новая Prisma migration:

```bash
docker compose up -d app --force-recreate --no-deps --build
docker compose exec app npx prisma migrate deploy
```

Примечание:

- контейнер `app` и так запускает `prisma migrate deploy` в `CMD`
- отдельный ручной вызов полезен для явной проверки и диагностики

## Операционные команды

### Запустить сервисы

```bash
docker compose up -d
```

### Остановить сервисы

```bash
docker compose down
```

### Посмотреть статус

```bash
docker compose ps
```

### Логи приложения

```bash
docker compose logs -f app
```

### Логи базы

```bash
docker compose logs -f db
```

### Перезапустить только приложение

```bash
docker compose restart app
```

### Перезапустить только базу

```bash
docker compose restart db
```

## Локальная разработка

1. Установите зависимости:

```bash
npm install
```

2. Поднимите PostgreSQL:

```bash
docker compose up -d db
```

3. Сгенерируйте Prisma Client:

```bash
npm run db:generate
```

4. Примените миграции:

```bash
npm run db:deploy
```

5. При необходимости засеять данные:

```bash
npm run db:seed
```

6. Запустите dev server:

```bash
npm run dev
```

## Важные замечания

- Если приложение открывается по обычному `http`, не включайте принудительно secure-cookie.
- Публичный адрес интерфейса задаётся через `FRONTEND_URL` и `APP_URL`.
- Для production лучше не хранить реальные секреты в `.env.example`.
- Вложения заказов лежат в каталоге, примонтированном в `/app/storage`.
- При удалении заказа должны удаляться и связанные файлы заказа.

## Что уже реализовано

- кабинет врача
- профиль и клиники
- пациенты
- визард создания заказа
- список и карточка заказов
- админка клиентов
- админка заказов
- история статусов
- локальная авторизация и приглашения

## Полезные команды

```bash
# только приложение
docker compose up -d app --force-recreate --no-deps --build

# только пересоздать app без сборки
docker compose up -d app --force-recreate --no-deps

# применить миграции
docker compose exec app npx prisma migrate deploy

# запустить сидер
docker compose exec app npm run db:seed

# посмотреть логи
docker compose logs -f app
docker compose logs -f db
```
