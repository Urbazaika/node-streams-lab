const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const { getSafePath, fileExists } = require('./safePath');


const FILES_DIR = path.resolve(__dirname, '../files');


async function getFilesList() {
  const entries = await fs.promises.readdir(FILES_DIR, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.isFile()) {
      const filePath = path.join(FILES_DIR, entry.name);
      const stat = await fs.promises.stat(filePath);
      files.push({ name: entry.name, size: stat.size });
    }
  }
  return files;
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' Б';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
  return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
}

async function createArchive(req, res) {
  let files = req.query.files;

  if (!files) {
    return res.status(400).json({ error: 'Не выбрано ни одного файла' });
  }
  if (!Array.isArray(files)) {
    files = [files];
  }

  const validFiles = [];
  for (const filename of files) {
    const filePath = getSafePath(FILES_DIR, filename);
    if (!filePath) {
      return res.status(400).json({ error: `Недопустимое имя файла: ${filename}` });
    }
    if (!(await fileExists(filePath))) {
      return res.status(404).json({ error: `Файл не найден: ${filename}` });
    }
    validFiles.push({ filename, filePath });
  }

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="bundle.zip"');

  const archive = archiver('zip', { zlib: { level: 9 } });

  archive.on('error', (err) => {
    console.error('Ошибка архивации:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Ошибка сборки архива' });
    } else {
      res.end();
    }
  });

  archive.pipe(res);

  req.on('close', () => {
    archive.abort();
  });

  for (const { filename, filePath } of validFiles) {
    archive.file(filePath, { name: filename });
  }

  const manifestContent = [
    'Manifest',
    '========',
    `Дата сборки: ${new Date().toISOString()}`,
    `Количество файлов: ${validFiles.length}`,
    '',
    'Список файлов:',
    ...validFiles.map(f => `  - ${f.filename}`)
  ].join('\n');

  archive.append(manifestContent, { name: 'manifest.txt' });

  await archive.finalize();
}

module.exports = { getFilesList, formatSize, createArchive, FILES_DIR };