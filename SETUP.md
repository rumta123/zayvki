# 🚀 Zayavki - Полная система управления заявками и тест-драйвами

## ✅ Статус проекта: ГОТОВ К ЗАПУСКУ

Все компоненты полностью реализованы и интегрированы:

### Backend (NestJS)
- ✅ .env конфигурация с переменными окружения
- ✅ @nestjs/config для управления переменными
- ✅ PostgreSQL БД с TypeORM
- ✅ JWT аутентификация с ролями (admin, manager, user)
- ✅ Swagger/OpenAPI документация на `/api`
- ✅ Все CRUD операции для:
  - Users (создание, удаление, получение списка)
  - Requests (заявки с статусами и приоритетами)
  - Comments (комментарии к заявкам)
  - Attachments (вложения к комментариям)
  - Audit Logs (логирование всех операций)

### Frontend (React + Vite)
- ✅ Полная интеграция с API через `apiService.js`
- ✅ Dashboard с навигацией
- ✅ RequestsPage (управление заявками)
- ✅ UserManagement (управление пользователями - для admin/manager)
- ✅ AuditLogsPage (просмотр логов - для admin)
- ✅ RequestForm компонент для создания заявок
- ✅ RequestDetail модальное окно для просмотра деталей и комментариев
- ✅ Tailwind CSS стилизация
- ✅ React Router для навигации
- ✅ Условный рендеринг по ролям

## 📋 Требования

- Node.js (v18+)
- PostgreSQL (v12+)
- npm или yarn

## 🔧 Подготовка к запуску

### 1. Установка зависимостей

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Создание БД PostgreSQL

```sql
-- Создать базу данных
CREATE DATABASE zayavki_db;

-- Подключиться к БД и создать схему (TypeORM создаст таблицы автоматически)
```

### 3. Проверка конфигурации

Backend `.env` файл уже предварительно заполнен. Убедитесь, что:

```
DB_HOST=localhost          # Хост PostgreSQL
DB_PORT=5432              # Порт PostgreSQL
DB_USERNAME=postgres      # Пользователь БД
DB_PASSWORD=12345         # Пароль (измените при необходимости!)
DB_NAME=zayavki_db        # Имя БД
PORT=3000                 # Порт бэкенда
JWT_SECRET=your_secret... # Секрет для JWT
```

⚠️ **ВАЖНО**: Измените `DB_PASSWORD` и `JWT_SECRET` в production-окружении!

## 🚀 Запуск приложения

### Вариант 1: Запуск обоих сервисов одновременно

Из корневой папки проекта:

```bash
npm run dev
```

Это запустит:
- Backend на `http://localhost:3000`
- Frontend на `http://localhost:5173`

### Вариант 2: Запуск отдельно

**Backend:**
```bash
cd backend
npm run start:dev
```

**Frontend** (в другом терминале):
```bash
cd frontend
npm run dev
```

## 📚 Swagger документация

После запуска бэкенда перейдите на:
```
http://localhost:3000/api
```

Здесь можно:
- 📖 Посмотреть все endpoint'ы
- 🔍 Видеть параметры и примеры
- 🧪 Тестировать запросы прямо из браузера
- 🔐 Использовать Bearer Token для protected routes

## 🔐 Тестовые учетные данные

### Создание пользователей

Используйте эндпоинт `/auth/register`:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123",
    "fullName": "Admin User",
    "phone": "+79999999999"
  }'
```

### Вход в систему

Используйте эндпоинт `/auth/login`:

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123"
  }'
```

**Ответ содержит JWT токен** (используйте в заголовке `Authorization: Bearer <token>`)

## 🗂️ Структура проекта

```
zayavki/
├── backend/              # NestJS приложение
│   ├── src/
│   │   ├── auth/        # Аутентификация и роли
│   │   ├── users/       # Управление пользователями
│   │   ├── requests/    # Управление заявками
│   │   ├── comments/    # Комментарии
│   │   ├── attachments/ # Вложения
│   │   ├── audit-logs/  # Логирование операций
│   │   ├── request-status/   # Статусы заявок
│   │   ├── request-priority/ # Приоритеты заявок
│   │   ├── main.ts      # Entry point, Swagger config
│   │   └── app.module.ts
│   ├── .env             # Переменные окружения
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/            # React приложение
    ├── src/
    │   ├── pages/
    │   │   ├── Dashboard.jsx        # Главная страница с навигацией
    │   │   ├── RequestsPage.jsx     # Управление заявками
    │   │   ├── UserManagement.jsx   # Управление пользователями
    │   │   └── AuditLogsPage.jsx    # Логи операций
    │   ├── components/
    │   │   ├── RequestForm.jsx      # Форма создания заявки
    │   │   └── RequestDetail.jsx    # Детали заявки и комментарии
    │   ├── services/
    │   │   └── apiService.js        # Централизованный API клиент
    │   ├── context/
    │   │   └── AuthContext.jsx      # Контекст аутентификации
    │   ├── App.jsx
    │   └── main.jsx
    ├── package.json
    └── vite.config.js
```

## 📡 API Endpoints

### Аутентификация
- `POST /auth/register` - Регистрация нового пользователя
- `POST /auth/login` - Вход (возвращает JWT)
- `GET /auth/profile` - Получить профиль текущего пользователя (требует токен)

### Пользователи (admin только)
- `GET /auth/users` - Список всех пользователей
- `PUT /auth/users/:id` - Обновить пользователя
- `DELETE /auth/users/:id` - Удалить пользователя

### Заявки
- `GET /requests` - Все заявки
- `POST /requests` - Создать заявку
- `GET /requests/:id` - Получить заявку
- `PUT /requests/:id` - Обновить заявку
- `DELETE /requests/:id` - Удалить заявку
- `POST /requests/:id/assign` - Назначить исполнителя
- `POST /requests/:id/change-status` - Изменить статус
- `POST /requests/:id/close` - Закрыть заявку

### Комментарии
- `GET /comments/request/:id` - Комментарии к заявке
- `POST /comments` - Добавить комментарий
- `DELETE /comments/:id` - Удалить комментарий

### И многие другие...

Полный список смотрите на `http://localhost:3000/api` ✨

## 🧪 Тестирование функциональности

1. **Откройте браузер**: `http://localhost:5173`
2. **Зарегистрируйтесь** или используйте созданный аккаунт
3. **На Dashboard**:
   - Создайте новую заявку
   - Измените ее статус
   - Добавьте комментарий
   - (Если admin/manager) Управляйте пользователями
   - (Если admin) Смотрите логи операций

## 🐛 Решение проблем

### PostgreSQL не подключается
```bash
# Проверьте, запущен ли PostgreSQL
# На Windows: Services → PostgreSQL

# Проверьте учетные данные в .env
# Все ли правильно указано в DB_*?
```

### Порт 3000 занят
```bash
# Найдите процесс, занимающий порт 3000 и закройте его
# Или измените PORT в .env файле
```

### Migrations не создались
```bash
# TypeORM автоматически создает таблицы
# Если этого не произошло, проверьте консоль бэкенда на ошибки
```

## 📝 Примечания разработчика

### API Service

Все API запросы делаются через единый сервис `/frontend/src/services/apiService.js`:

```javascript
// Пример использования
import { requestsService } from '@/services/apiService';

const requests = await requestsService.getAll();
const newRequest = await requestsService.create(data, userId);
```

### Аутентификация

JWT токен автоматически:
- Сохраняется в localStorage при входе
- Отправляется в заголовке `Authorization: Bearer <token>` для всех запросов
- Стирается при выходе

### Роли и права

- **admin**: Полный доступ ко всем функциям
- **manager**: Может управлять заявками и пользователями
- **user**: Может создавать заявки и добавлять комментарии

## 🎯 Следующие шаги

- ✨ Добавить file upload для вложений (аттачменты)
- 🔔 Добавить push-уведомления о новых заявках
- 📊 Добавить статистику и дашборд аналитики
- 🔍 Добавить полнотекстовый поиск по заявкам
- 📱 Оптимизация для мобильных устройств

## 📧 Поддержка

При возникновении проблем:
1. Проверьте консоль браузера (F12)
2. Проверьте логи бэкенда в терминале
3. Убедитесь, что БД подключена
4. Проверьте файл `.env`

---

**Готово! Приложение полностью функционально и готово к использованию.** 🎉
