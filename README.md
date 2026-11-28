# Roommate Expenses

A serverless roommate expense dashboard for Kushal and Keshav.

## Data and access

- Viewing, adding, editing, and deleting expenses use the public API; no password or authentication is required.
- Anyone with the dashboard URL can add, edit, or delete expenses.
- Records remain in private Vercel Blob objects under `expenses/`.

## Configuration

A connected Blob store provides `BLOB_READ_WRITE_TOKEN`. For local work, copy `.env.example` to `.env` and add a Blob token.

## Run and test

```bash
npm install
npm test
npx vercel dev
```
