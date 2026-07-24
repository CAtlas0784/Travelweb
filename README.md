# AI แนะนำสถานที่ท่องเที่ยวจังหวัดอุทัยธานี

โครงงาน AiSlop

Production-ready starter for an Uthai Thani AI travel assistant with a React/Vite frontend and Express/Prisma backend.

## 1. Folder Structure

- `apps/api` - Node.js, Express, Prisma, JWT auth, AI provider fallback.
- `apps/web` - React, TypeScript, Vite, TailwindCSS, shadcn-style UI, Framer Motion.

## 2. Database Schema

Prisma models cover users, conversations, messages, saved places, favorites, settings, and trending places. See `apps/api/prisma/schema.prisma`.

## 3. Backend Architecture

Express routes are split by domain: auth, chat, conversations, places, favorites, settings, and user profile. Security middleware uses Helmet, CORS, rate limiting, JWT, bcrypt, Zod validation, and Prisma parameterized queries.

## 4. API Design

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/conversations`
- `POST /api/conversations`
- `PATCH /api/conversations/:id`
- `DELETE /api/conversations/:id`
- `GET /api/conversations/:id/messages`
- `POST /api/chat`
- `POST /api/chat/stream`
- `GET /api/places/trending`
- `GET /api/favorites`
- `POST /api/favorites/:placeId`
- `DELETE /api/favorites/:placeId`
- `GET /api/saved-places`
- `POST /api/saved-places/:placeId`
- `DELETE /api/saved-places/:placeId`
- `GET /api/settings`
- `PATCH /api/settings`

## 5. Frontend Architecture

The React app has route-level auth pages and a three-column chat workspace. Components are reusable and typed, with isolated API and auth providers.

## 6. Authentication

JWT access tokens are stored in `localStorage` when Remember Me is enabled and `sessionStorage` otherwise. Passwords are hashed with bcrypt.

## 7. UI Components

The UI uses local shadcn-style components, Tailwind tokens, glass panels, responsive sidebars, Markdown rendering, syntax highlighting, motion transitions, copy, regenerate, and stop generation controls.

## 8. AI Integration

The backend calls Gemini first. If Gemini fails, it retries with OpenAI. The frontend receives a normal answer without provider details.

## 9. Railway Deployment

Set `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, and `CLIENT_ORIGIN` in Railway. Deploy the API from `apps/api`.

## 10. Final Optimization

Run lint/build before deployment:

```bash
npm install
npm run db:migrate
npm run db:seed
npm run build
```

For local testing and public deployment steps, read `DEPLOYMENT.md`.
