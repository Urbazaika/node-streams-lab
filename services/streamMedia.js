const fs = require('fs');
const path = require('path');
const { getSafePath, fileExists } = require('./safePath');

const MEDIA_DIR = path.resolve(__dirname, '../media');

const MIME_TYPES = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav'
};

const CHUNK_SIZE = 1024 * 1024;

async function streamMedia(req, res) {
  const { filename } = req.params;

  const filePath = getSafePath(MEDIA_DIR, filename);
  if (!filePath) {
    return res.status(400).json({ error: 'Недопустимое имя файла' });
  }

  if (!(await fileExists(filePath))) {
    return res.status(404).json({ error: 'Файл не найден' });
  }

  const ext = path.extname(filename).toLowerCase();
  const mimeType = MIME_TYPES[ext] || 'application/octet-stream';

  const { size: fileSize } = await fs.promises.stat(filePath);

  const rangeHeader = req.headers.range;

  if (rangeHeader) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader);
    if (!match) {
      return res.status(416)
        .set('Content-Range', `bytes */${fileSize}`)
        .end();
    }

    const start = Number(match[1]);
    const requestedEnd = match[2] ? Number(match[2]) : start + CHUNK_SIZE - 1;
    const end = Math.min(requestedEnd, fileSize - 1);

    if (start >= fileSize || start > end) {
      return res.status(416)
        .set('Content-Range', `bytes */${fileSize}`)
        .end();
    }

    const contentLength = end - start + 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': contentLength,
      'Content-Type': mimeType
    });

    const stream = fs.createReadStream(filePath, { start, end });

    req.on('close', () => stream.destroy());

    stream.pipe(res);

  } else {
    res.writeHead(200, {
      'Content-Length': fileSize,
      'Accept-Ranges': 'bytes',
      'Content-Type': mimeType
    });

    const stream = fs.createReadStream(filePath);
    req.on('close', () => stream.destroy());

    stream.pipe(res);
  }
}

module.exports = { streamMedia, MEDIA_DIR };