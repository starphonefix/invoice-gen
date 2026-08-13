# Invoice Gen (static)

Static invoice app for GitHub Pages. Data is stored in the browser (`localStorage`). Clearing browser data removes invoices.

## Login

- Username: `atanes`
- Password: `melissa2026`

Client-side only (not strong security).

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:5173/invoice-gen/

Or double-click `start.bat`.

## Build

```bash
npm run build
```

Output goes to `dist/`.

## GitHub Pages

This repo deploys with GitHub Actions to:

`https://<your-user>.github.io/invoice-gen/`

Default sender/company values come from invoice INV-0003 (Diango Efrain Atanes Galardis).
