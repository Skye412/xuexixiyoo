/**
 * 环境变量加载
 */

const fs = require('node:fs');
const path = require('node:path');

function loadLocalEnv(filePath) {
  const candidates = filePath
    ? [filePath]
    : [
        path.resolve(process.cwd(), '.env'),
        path.resolve(process.cwd(), '..', '.env')
      ];

  const envPath = candidates.find((candidate) => fs.existsSync(candidate));

  if (!envPath) {
    return;
  }

  const content = fs.readFileSync(envPath, 'utf8');

  for (const line of content.split(/\r?\n/u)) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separator = trimmed.indexOf('=');

    if (separator === -1) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    const value = trimmed.slice(separator + 1).trim().replace(/^["']|["']$/gu, '');

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

module.exports = { loadLocalEnv };
