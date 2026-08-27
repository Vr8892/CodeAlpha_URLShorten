# Shortline URL Shortener

A small URL shortener built with Node.js, Express, and SQLite. It includes a responsive frontend, JSON API, and persistent local URL mappings.

## Requirements

Node.js 22.5 or newer is required for the built-in `node:sqlite` module.

## Run locally

```powershell
npm install
npm start
```

Open `http://localhost:3000` in a browser.

## API

Create a short URL:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/shorten -ContentType 'application/json' -Body '{"url":"https://example.com"}'
```

The response contains `short_code`, `original_url`, and `short_url`. Visiting the short URL redirects to the original destination. Mappings are stored in `urls.db`; set `DATABASE_PATH` to use another SQLite file.

## Tests

```powershell
npm test
```
