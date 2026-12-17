const express = require('express');
const path = require('path');
const fs = require('fs');
const { streamMedia, MEDIA_DIR } = require('./services/streamMedia');
const { getFilesList, formatSize, createArchive } = require('./services/archive');

const app = express();
const PORT = 3000;

// Раздаём статику из папки public/
app.use(express.static(path.join(__dirname, 'public')));

// 1. Список медиафайлов
app.get('/api/media', async (req, res) => {
  try {
    const entries = await fs.promises.readdir(MEDIA_DIR, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      if (entry.isFile()) {
        const filePath = path.join(MEDIA_DIR, entry.name);
        const stat = await fs.promises.stat(filePath);
        files.push({ name: entry.name, size: stat.size });
      }
    }
    res.json(files);
  } catch (error) {
    res.status(500).json({ error: 'Ошибка чтения папки media' });
  }
});

// 2. Стриминг медиа (Range / 206)
app.get('/api/stream/:filename', streamMedia);

// 3. Список файлов для архивации
app.get('/api/files', async (req, res) => {
  try {
    const files = await getFilesList();
    res.json(files.map(f => ({ name: f.name, size: formatSize(f.size) })));
  } catch (error) {
    res.status(500).json({ error: 'Ошибка чтения папки files' });
  }
});

// 4. Потоковая ZIP-архивация
app.get('/api/archive', createArchive);

app.listen(PORT, () => {
  console.log(`🚀 Сервер запущен: http://localhost:${PORT}`);
});