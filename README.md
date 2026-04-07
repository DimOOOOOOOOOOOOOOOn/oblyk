# Облік — Система управління виробництвом

Веб-додаток для обліку сировини, виробництва та продажів на малому підприємстві.

![Dashboard](https://img.shields.io/badge/React-18-blue?logo=react)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-green?logo=supabase)
![Vercel](https://img.shields.io/badge/Deployed-Vercel-black?logo=vercel)
![License](https://img.shields.io/badge/License-MIT-yellow)

## Демо

🌐 **Живий додаток:** [oblyk.vercel.app](https://oblyk.vercel.app)

| Акаунт | Email | Пароль |
|--------|-------|--------|
| Демо | demo@test.com | demo123 |
| Тестовий | test@test.com | test123 |

---

## Про проєкт

Цей додаток розроблено як дипломна робота для автоматизації процесів обліку на виробничому підприємстві. Система дозволяє відстежувати повний цикл: від закупівлі сировини до продажу готової продукції.

### Основний функціонал

- **Товари** — управління сировиною та готовою продукцією з одиницями виміру та мінімальними залишками
- **Постачальники** — база постачальників з контактною інформацією
- **Закупівлі** — оформлення закупівель з автоматичним поповненням складу
- **Склад** — облік залишків сировини з попередженнями про низький запас
- **Рецептури** — створення рецептур виробництва з переліком інгредієнтів
- **Виробництво** — виготовлення продукції з автоматичним списанням інгредієнтів зі складу
- **Магазин** — облік готової продукції доступної для продажу
- **Переміщення** — переміщення товарів між складом і магазином
- **Продаж** — оформлення продажів з автоматичним списанням з магазину
- **Звіти** — аналітика з графіками закупівель, продажів і прибутку
- **Авторизація** — система акаунтів де кожен користувач бачить тільки свої дані

---

## Технології

| Технологія | Версія | Призначення |
|-----------|--------|-------------|
| React | 18 | Інтерфейс користувача |
| Vite | 5 | Збірка проєкту |
| Tailwind CSS | 3 | Стилізація |
| Supabase | 2 | База даних PostgreSQL + Auth |
| React Query | 5 | Управління станом і запитами |
| React Router | 6 | Маршрутизація |
| Recharts | 2 | Графіки та діаграми |
| Radix UI | — | UI компоненти |
| Lucide React | — | Іконки |
| Vercel | — | Хостинг |

---

## Архітектура
src/
├── api/
│   ├── supabaseClient.js    # Підключення до Supabase
│   └── db.js                # Абстракція для роботи з БД
├── components/
│   ├── ui/                  # Базові UI компоненти (Radix UI)
│   ├── shared/              # Спільні компоненти
│   ├── products/            # Форма товарів
│   └── suppliers/           # Форма постачальників
├── hooks/
│   └── use-mobile.js        # Хук для адаптивності
├── lib/
│   ├── utils.js             # Утиліти
│   ├── query-client.js      # React Query конфіг
│   └── PageNotFound.jsx     # Сторінка 404
├── pages/                   # Всі сторінки додатку
│   ├── Dashboard.jsx        # Головна панель
│   ├── Products.jsx         # Товари
│   ├── Suppliers.jsx        # Постачальники
│   ├── Purchases.jsx        # Закупівлі
│   ├── WarehousePage.jsx    # Склад
│   ├── StorePage.jsx        # Магазин
│   ├── Transfers.jsx        # Переміщення
│   ├── Recipes.jsx          # Рецептури
│   ├── Production.jsx       # Виробництво
│   ├── Sales.jsx            # Продажі
│   ├── Reports.jsx          # Звіти
│   └── Login.jsx            # Авторизація
├── App.jsx                  # Головний компонент
├── Layout.jsx               # Розмітка з навігацією
└── pages.config.js          # Конфігурація роутингу

---

## База даних

Схема PostgreSQL в Supabase містить 9 таблиць:
products          — товари та сировина
suppliers         — постачальники
warehouse         — залишки на складі
store             — залишки в магазині
purchases         — закупівлі
sales             — продажі
transfers         — переміщення між складом і магазином
recipes           — рецептури виробництва
production_batches — партії виробництва

Кожна таблиця має поле `user_id` — дані повністю ізольовані між акаунтами через Row Level Security (RLS).

---

## Локальна розробка

### Вимоги
- Node.js 18+
- npm 9+
- Акаунт Supabase (безкоштовно)

### Встановлення

**1. Клонуй репозиторій:**
```bash
git clone https://github.com/твій_username/oblyk.git
cd oblyk
```

**2. Встанови залежності:**
```bash
npm install
```

**3. Створи файл `.env.local`:**
VITE_SUPABASE_URL=https://твій-id.supabase.co
VITE_SUPABASE_ANON_KEY=твій-anon-key

**4. Запусти проєкт:**
```bash
npm run dev
```

**5. Відкрий у браузері:**
http://localhost:5173

---

## Розгортання на Vercel

**1. Встанови Vercel CLI:**
```bash
npm install -g vercel
```

**2. Задеплой:**
```bash
vercel --prod
```

**3. Додай змінні середовища у Vercel:**
```bash
vercel env add VITE_SUPABASE_URL
vercel env add VITE_SUPABASE_ANON_KEY
```

---

## Налаштування Supabase

**1. Створи таблиці** — виконай SQL скрипт з файлу `supabase/schema.sql`

**2. Налаштуй URL** — Authentication → URL Configuration:
- Site URL: `https://твій-проєкт.vercel.app`
- Redirect URLs: `http://localhost:5173`

---

## Скріншоти

> Додай скріншоти свого додатку сюди

---

## Автор

**Твоє Ім'я** — студент [Назва університету]

- GitHub: [@твій_username](https://github.com/твій_username)
- Email: твій@email.com

---

## Ліцензія

MIT License — використовуй вільно для навчання та особистих проєктів.
