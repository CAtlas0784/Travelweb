# Repository Overview

This repository contains one active product and an archived predecessor.

```
├── assistant/   ← ACTIVE: SiamAtlas — Thailand trip planner (Next.js)
│     Plans a Thailand trip from dates and a budget: daily plan, stay,
│     festivals and total cost. Events update four times a day. Live at https://siamatlas.vercel.app
│     See assistant/README.md for setup, tests, and Vercel deployment.
│
└── legacy/      ← ARCHIVED: โครงงาน Ai แนะนำสถานที่ท่องเที่ยวจังหวัดอุทัยธานี
      The original Uthai Thani travel assistant (Express + Prisma API in
      legacy/apps, Vite web app, start/build .bat scripts, project brief
      PM.txt, and the project poster .bmp). Kept for history — not
      maintained, not deployed. All code also lives in git history.
```

## Working on the active platform

```bash
cd assistant
npm install
npm run dev          # http://localhost:3000
npm run test         # Vitest unit tests
npm run test:e2e     # Playwright e2e (build first)
```

Root-level tooling is intentionally minimal: `.gitignore`, `.prettierrc`,
`.npmrc`, and this README. Each subfolder is self-contained.
