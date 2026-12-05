import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const QUOTES_DIR = resolve(__dirname, '../src/data/quotes');

const FILES = [
  { file: 'en.json', expectedLang: 'en' },
  { file: 'ar.json', expectedLang: 'ar' },
];

const ALLOWED_LANGS = new Set(['en', 'ar']);
const MAX_LENGTH = 200;

function normalizeText(str) {
  return String(str || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

const errors = [];
const seenIds = new Set();
const seenTexts = new Set();
const summary = {};

for (const { file, expectedLang } of FILES) {
  const fullPath = resolve(QUOTES_DIR, file);
  let entries;
  try {
    entries = JSON.parse(readFileSync(fullPath, 'utf8'));
  } catch (err) {
    errors.push(`${file}: invalid JSON (${err.message})`);
    continue;
  }

  if (!Array.isArray(entries)) {
    errors.push(`${file}: root value must be an array`);
    continue;
  }

  let attributedCount = 0;

  entries.forEach((item, index) => {
    const loc = `${file}[${index}]`;
    if (!item || typeof item !== 'object') {
      errors.push(`${loc}: entry must be an object`);
      return;
    }

    for (const key of ['id', 'text', 'author', 'work', 'lang']) {
      if (typeof item[key] !== 'string' || !item[key].trim()) {
        errors.push(`${loc}: missing or empty "${key}"`);
      }
    }

    if (typeof item.verified !== 'boolean') {
      errors.push(`${loc}: "verified" must be a boolean`);
    } else if (!item.verified) {
      attributedCount += 1;
    }

    if (!ALLOWED_LANGS.has(item.lang)) {
      errors.push(`${loc}: unknown language "${item.lang}"`);
    } else if (item.lang !== expectedLang) {
      errors.push(`${loc}: lang "${item.lang}" does not match ${file} (${expectedLang})`);
    }

    if (typeof item.text === 'string' && item.text.length > MAX_LENGTH) {
      errors.push(`${loc} (${item.id}): text exceeds ${MAX_LENGTH} chars (${item.text.length})`);
    }

    if (item.id) {
      if (seenIds.has(item.id)) {
        errors.push(`${loc}: duplicate id "${item.id}"`);
      }
      seenIds.add(item.id);
    }

    if (item.text) {
      const norm = normalizeText(item.text);
      if (seenTexts.has(norm)) {
        errors.push(`${loc} (${item.id}): duplicate quote text`);
      }
      seenTexts.add(norm);
    }
  });

  summary[expectedLang] = {
    total: entries.length,
    attributed: attributedCount,
  };
}

if (errors.length > 0) {
  console.error('Quote validation failed:\n' + errors.map((e) => ` - ${e}`).join('\n'));
  process.exit(1);
}

console.log('Quotes validated successfully:', summary);
