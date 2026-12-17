const path = require('path');
const fs = require('fs');


function getSafePath(baseDir, filename) {  
  if (filename.includes('..')) {
    return null;
  }

  const safeName = path.basename(filename);
  const resolved = path.resolve(baseDir, safeName);

  if (!resolved.startsWith(path.resolve(baseDir))) {
    return null;
  }

  return resolved;
}

async function fileExists(filePath) {
  try {
    await fs.promises.access(filePath, fs.constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

module.exports = { getSafePath, fileExists };