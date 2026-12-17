# Roommate Expenses

A serverless roommate expense dashboard for Kushal and Keshav.

## Data and access

- Viewing, adding, editing, deleting, settling, and restoring expenses use the public API; no password or authentication is required.
- Anyone with the dashboard URL can add, edit, delete, settle, or restore expenses. Monthly archive and restore actions retain confirmation prompts.
- Records remain in private Vercel Blob objects under `expenses/`.

## Configuration

A connected Blob store provides `BLOB_READ_WRITE_TOKEN`. For local work, copy `.env.example` to `.env`, and add a Blob token.

## Run and test

```bash
npm install
npm test
npx vercel dev
```
