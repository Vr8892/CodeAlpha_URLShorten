const crypto = require('node:crypto');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const express = require('express');

const PORT = Number(process.env.PORT || 3000);
const DATABASE_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'urls.db');
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

function createApp(databasePath = DATABASE_PATH) {
  const database = new DatabaseSync(databasePath);
  database.exec(`
    CREATE TABLE IF NOT EXISTS urls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      short_code TEXT NOT NULL UNIQUE,
      original_url TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const findCode = database.prepare('SELECT 1 FROM urls WHERE short_code = ?');
  const insertUrl = database.prepare('INSERT INTO urls (short_code, original_url) VALUES (?, ?)');
  const findUrl = database.prepare('SELECT original_url FROM urls WHERE short_code = ?');

  function generateCode() {
    let code;
    do {
      code = [...crypto.randomBytes(6)]
        .map((byte) => ALPHABET[byte % ALPHABET.length])
        .join('');
    } while (findCode.get(code));
    return code;
  }

  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, 'public')));

  app.post('/api/shorten', (request, response) => {
    const originalUrl = String(request.body?.url || '').trim();
    let parsedUrl;

    try {
      parsedUrl = new URL(originalUrl);
    } catch {
      parsedUrl = null;
    }

    if (!parsedUrl || !['http:', 'https:'].includes(parsedUrl.protocol) || !parsedUrl.hostname) {
      return response.status(400).json({ error: 'Enter a valid URL starting with http:// or https://.' });
    }

    const shortCode = generateCode();
    insertUrl.run(shortCode, originalUrl);
    return response.status(201).json({
      short_code: shortCode,
      original_url: originalUrl,
      short_url: `${request.protocol}://${request.get('host')}/${shortCode}`
    });
  });

  app.get('/:shortCode', (request, response) => {
    const url = findUrl.get(request.params.shortCode);
    if (!url) return response.status(404).json({ error: 'Short URL not found.' });
    return response.redirect(url.original_url);
  });

  app.locals.closeDatabase = () => database.close();
  return app;
}

if (require.main === module) {
  createApp().listen(PORT, () => console.log(`Shortline running at http://localhost:${PORT}`));
}

module.exports = { createApp };
