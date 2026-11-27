# Local Test and Public Deployment Guide

คู่มือนี้คือขั้นตอนครบสำหรับ local test, GitHub, Railway backend, PostgreSQL, และ Vercel frontend.

## 1. ไฟล์ที่ไม่ควรขึ้น GitHub

ไฟล์ที่ `.gitignore` กันไว้แล้ว:

- `node_modules` - dependency จำนวนมาก ไม่ต้อง push
- `dist` - output build สร้างใหม่ได้
- `.env` และ `.env.*` - secret/API key ห้าม push
- `coverage` - test output
- `*.log` - log runtime
- `.DS_Store` - macOS metadata
- `apps/api/prisma/dev.db` - local sqlite fallback ถ้ามี

ไฟล์ที่ควรขึ้น GitHub:

- `.env.example`
- `package.json`
- `package-lock.json`
- `apps/api/prisma/schema.prisma`
- `apps/api/prisma/migrations/**`
- `Start-Web.bat`
- `Start-Backend.bat`
- `Start-Web-With-Backend.bat`
- `Start-Backend-Postgres.bat`
- `Build.bat`

## 2. Local Test แบบไม่ต้องมี Database

ใช้สำหรับดู flow ก่อน public:

1. ดับเบิลคลิก `Start-Backend.bat`
2. เช็ก backend:

```text
http://127.0.0.1:4000/health
```

ต้องได้ประมาณ:

```json
{ "status": "ok", "mode": "demo" }
```

3. ดับเบิลคลิก `Start-Web-With-Backend.bat`
4. เปิดเว็บ:

```text
http://127.0.0.1:5173/
```

โหมดนี้ register/login/chat ได้ แต่ข้อมูลอยู่ใน memory ปิด backend แล้วข้อมูลหาย

## 3. Local Test แบบ PostgreSQL จริง

ต้องมี PostgreSQL ก่อน เช่น local PostgreSQL, Railway PostgreSQL, หรือ Neon

สร้างไฟล์:

```text
apps/api/.env
```

ใส่:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/uthai_travel"
PORT=4000
CLIENT_ORIGIN="http://127.0.0.1:5173"
JWT_SECRET="replace-with-a-long-random-secret-123456789"
GEMINI_API_KEY=""
OPENAI_API_KEY=""
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=120
```

จากนั้นดับเบิลคลิก:

```text
Start-Backend-Postgres.bat
```

มันจะรัน:

- `npm run db:migrate -w apps/api`
- `npm run db:seed -w apps/api`
- `npm run dev -w apps/api`

แล้วเปิด frontend จริงด้วย:

```text
Start-Web-With-Backend.bat
```

## 4. Build ก่อน Push/Public

ดับเบิลคลิก:

```text
Build.bat
```

สิ่งที่มันเช็ก:

- Prisma schema valid
- Frontend TypeScript
- Demo backend TypeScript
- Frontend production build

ถ้า build ผ่าน ค่อย commit/push

```powershell
git status
git add .
git commit -m "Prepare public test"
git push
```

## 5. API Key ต้องใส่ตรงไหน

### Backend only, ห้ามใส่ใน Vercel frontend

ใส่ใน Railway service variables ของ backend:

```env
GEMINI_API_KEY="your-gemini-api-key"
OPENAI_API_KEY="your-openai-api-key"
JWT_SECRET="long-random-secret"
DATABASE_URL="${{Postgres.DATABASE_URL}}"
CLIENT_ORIGIN="https://your-vercel-domain.vercel.app"
NODE_ENV="production"
```

หมายเหตุ:

- `GEMINI_API_KEY` คือ primary AI
- `OPENAI_API_KEY` คือ fallback ถ้า Gemini fail
- ถ้าไม่มี `OPENAI_API_KEY` ระบบยังลอง Gemini ได้ แต่ fallback จะไม่ทำงาน
- ห้ามใช้ prefix `VITE_` กับ secret เพราะ Vite จะ bundle ค่าเข้า browser

### Frontend only

ใส่ใน Vercel environment variables:

```env
VITE_API_URL="https://your-railway-backend-domain.up.railway.app"
VITE_DEMO_MODE="false"
```

มีแค่นี้พอ ห้ามใส่ Gemini/OpenAI key ใน Vercel frontend

## 6. Deploy Backend บน Railway

อ้างอิง official docs: Railway รองรับ service variables, PostgreSQL service มี `DATABASE_URL`, และสามารถตั้ง build/start command เองได้

ขั้นตอน:

1. เข้า Railway
2. Create Project
3. Add PostgreSQL
4. Add service from GitHub repo:

```text
Caramel0784/Project-AiSlop
```

5. เลือก branch:

```text
Slop
```

6. ตั้ง Root Directory ของ backend:

```text
apps/api
```

7. ตั้ง Variables ใน backend service:

```env
DATABASE_URL="${{Postgres.DATABASE_URL}}"
JWT_SECRET="long-random-secret-อย่างน้อย-32-ตัว"
GEMINI_API_KEY="your-gemini-api-key"
OPENAI_API_KEY="your-openai-api-key"
CLIENT_ORIGIN="https://your-vercel-domain.vercel.app"
NODE_ENV="production"
RATE_LIMIT_WINDOW_MS="900000"
RATE_LIMIT_MAX="120"
```

ถ้ายังไม่มี Vercel URL ให้ตั้งชั่วคราว:

```env
CLIENT_ORIGIN="http://127.0.0.1:5173"
```

แล้วกลับมาแก้หลัง deploy frontend เสร็จ

8. ตั้ง Build Command:

```bash
npm install && npm run build
```

9. ตั้ง Start Command:

```bash
npm run db:deploy && npm start
```

10. Deploy
11. เปิด public domain ของ Railway แล้วเช็ก:

```text
https://your-railway-domain.up.railway.app/health
```

ต้องได้:

```json
{ "status": "ok" }
```

## 7. Deploy Frontend บน Vercel

อ้างอิง official docs: Vercel monorepo ต้องเลือก Root Directory ของ project และ Vite ใช้ environment variable prefix `VITE_`

ขั้นตอน:

1. เข้า Vercel
2. Add New Project
3. Import GitHub repo:

```text
Caramel0784/Project-AiSlop
```

4. เลือก branch:

```text
Slop
```

5. ตั้ง Root Directory:

```text
apps/web
```

6. Framework Preset:

```text
Vite
```

7. Build Command:

```bash
npm run build
```

8. Output Directory:

```text
dist
```

9. Environment Variables:

```env
VITE_API_URL="https://your-railway-domain.up.railway.app"
VITE_DEMO_MODE="false"
```

10. Deploy
11. หลังได้ Vercel URL ให้กลับไป Railway แล้วแก้:

```env
CLIENT_ORIGIN="https://your-vercel-domain.vercel.app"
```

12. Redeploy Railway backend
13. ทดสอบ flow:

- Register
- Login
- New Chat
- Send message
- Rename chat
- Pin chat
- Delete chat
- Theme switch

## 8. Common Errors

### Register กดไม่ได้

Password ต้องมี:

- อย่างน้อย 8 ตัวอักษร
- ตัวพิมพ์ใหญ่
- ตัวพิมพ์เล็ก
- ตัวเลข

ตัวอย่าง:

```text
Test1234
```

### Frontend เปิดได้แต่ login fail

เช็กว่า backend เปิดอยู่:

```text
http://127.0.0.1:4000/health
```

เช็ก frontend env:

```env
VITE_API_URL="http://127.0.0.1:4000"
VITE_DEMO_MODE="false"
```

### Railway CORS error

แก้ Railway backend variable:

```env
CLIENT_ORIGIN="https://your-vercel-domain.vercel.app"
```

แล้ว redeploy backend

### AI ไม่ตอบ

เช็ก Railway backend variables:

```env
GEMINI_API_KEY
OPENAI_API_KEY
```

ถ้าไม่มี key ระบบ production AI จะตอบไม่ได้ครบ

### Prisma error

เช็ก:

```env
DATABASE_URL
```

และรันบน Railway:

```bash
npm run db:deploy
```

## 9. Official References

- Vercel Monorepos: https://vercel.com/docs/monorepos
- Vercel Vite: https://vercel.com/docs/frameworks/frontend/vite
- Vercel Environment Variables: https://vercel.com/docs/environment-variables
- Railway Variables: https://docs.railway.com/variables
- Railway PostgreSQL: https://docs.railway.com/databases/postgresql
- Railway Build and Start Commands: https://docs.railway.com/builds/build-and-start-commands
- Railway CLI run/migrations: https://docs.railway.com/cli/run
