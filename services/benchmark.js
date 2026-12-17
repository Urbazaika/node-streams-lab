const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { pipeline } = require('stream/promises');

const TMP_DIR = path.resolve(__dirname, '../tmp');

const getMemoryMb = () => (process.memoryUsage().rss / 1024 / 1024).toFixed(2);
const formatTime = (ms) => `${(ms / 1000).toFixed(2)} сек`;

async function generateBigFile() {
  console.log('📝 Генерация тестового файла big.log (~50 МБ)...');
  const filePath = path.join(TMP_DIR, 'big.log');
  const stream = fs.createWriteStream(filePath);
  const line = 'X'.repeat(1000) + '\n';
  const targetSize = 50 * 1024 * 1024;
  let written = 0;

  while (written < targetSize) {
    const ok = stream.write(line);
    written += line.length;
    if (!ok) {
      await new Promise((resolve) => stream.once('drain', resolve));
    }
  }
  stream.end();
  await new Promise((resolve) => stream.on('finish', resolve));
  console.log(`✅ Файл создан: ${(written / 1024 / 1024).toFixed(1)} МБ\n`);
  return filePath;
}

async function compressWithBuffer(srcPath, destPath) {
  console.log('📦 Сжатие через БУФЕРИЗАЦИЮ (fs.readFile + zlib.gzipSync)...');
  const memBefore = getMemoryMb();
  const timeStart = Date.now();

  const data = await fs.promises.readFile(srcPath);
  const compressed = zlib.gzipSync(data);
  await fs.promises.writeFile(destPath, compressed);

  const timeEnd = Date.now();
  const memAfter = getMemoryMb();
  console.log(`   Время: ${formatTime(timeEnd - timeStart)}`);
  console.log(`   RAM до: ${memBefore} МБ, после: ${memAfter} МБ`);
  console.log(`   Прирост RAM: ~${(Number(memAfter) - Number(memBefore)).toFixed(0)} МБ\n`);
}

async function compressWithStream(srcPath, destPath) {
  console.log('🌊 Сжатие через ПОТОКИ (pipeline)...');
  const memBefore = getMemoryMb();
  const timeStart = Date.now();

  await pipeline(
    fs.createReadStream(srcPath),
    zlib.createGzip(),
    fs.createWriteStream(destPath)
  );

  const timeEnd = Date.now();
  const memAfter = getMemoryMb();
  console.log(`   Время: ${formatTime(timeEnd - timeStart)}`);
  console.log(`   RAM до: ${memBefore} МБ, после: ${memAfter} МБ`);
  console.log(`   Прирост RAM: ~${(Number(memAfter) - Number(memBefore)).toFixed(0)} МБ\n`);
}

async function runBenchmark() {
  console.log('=== БЕНЧМАРК: Буферизация vs Потоки ===\n');
  const srcPath = await generateBigFile();
  await compressWithBuffer(srcPath, path.join(TMP_DIR, 'big-buffer.gz'));
  await compressWithStream(srcPath, path.join(TMP_DIR, 'big-stream.gz'));
  console.log('✅ Тест завершён!');
}

runBenchmark().catch(console.error);