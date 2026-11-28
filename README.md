# Roommate Expenses

A small, serverless roommate expense dashboard for Kushal and Keshav. It lists shared expenses, shows category and daily-spend summaries, and clearly states who owes whom and the settlement amount for an equal 50/50 split.

## Data and access

- Viewing uses the public `GET /api/expenses` endpoint.
- Creating, editing, and deleting use `POST /api/expenses` and require the server-side `HOUSEHOLD_PASSWORD`; the handler compares it with `timingSafeEqual`.
- Records live in private Vercel Blob objects under `expenses/`. They are not stored in this repository.
- Historical seed records recovered from the original deployment have intentionally been excluded from Git. Existing Vercel Blob data remains in place and is returned by the API.

## Configuration

Copy `.env.example` to `.env` for local work and supply a real `HOUSEHOLD_PASSWORD`. Configure the same variable in Vercel for Development, Preview, and Production. A Blob store connected to the Vercel project provides `BLOB_READ_WRITE_TOKEN`.

Never commit `.env`, Blob tokens, editing passwords, or exported expense JSON.

## Run and test

```bash
npm install
npm test
npx vercel dev
```

The site is a static `index.html` plus the Vercel Function at `api/expenses.js`.
