# Shreeji Associates Web App

React + Vite + TypeScript + Tailwind CSS web application for Shreeji Associates Legal Document Management.

## Features
- Login / Register
- Dashboard with stats
- Title Reports (add, edit, delete, Excel export)
- Mortgage Deeds (add, edit, delete, Excel export)
- Sale Deeds (add, edit, delete, Excel export)
- MIS Reports (daily submission, history, Excel export)
- Tasks (assign and track)
- AI Legal Assistant
- Admin Panel (approve members, reset passwords)
- Profile management

## Setup

```bash
pnpm install
```

## Development

```bash
pnpm dev
```

## Build for Production

```bash
pnpm build
```

## Environment Variables

Create a `.env` file:
```
VITE_API_URL=https://your-backend-url.railway.app
```

## Deployment

- Frontend: Deploy `dist/` folder to Vercel or Netlify
- Backend: Deploy `shreeji-associates-api` to Railway
