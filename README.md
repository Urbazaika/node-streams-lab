# Практическая работа №4.1 - Потоки, HTTP Range и архивация

## Описание
Node.js-приложение, демонстрирующее работу с потоками (Streams), HTTP Range-запросами и потоковой ZIP-архивацией без создания временных файлов.

## Структура проекта
- `services/safePath.js` — защита от Path Traversal
- `services/streamMedia.js` — стриминг медиа с поддержкой 206 Partial Content
- `services/archive.js` — потоковая сборка ZIP-архива через archiver
- `services/benchmark.js` — сравнение потребления RAM при буферизации и потоках
- `public/index.html` — веб-интерфейс (плеер + архиватор)

## Запуск
```bash
npm install
node services/benchmark.js   # Запуск бенчмарка памяти
node server.js               # Запуск сервера (http://localhost:3000)

API
GET /api/media — список медиафайлов
GET /api/stream/:filename — стриминг с поддержкой Range
GET /api/files — список файлов для архивации
GET /api/archive?files=a.txt&files=b.jpg — скачать ZIP


