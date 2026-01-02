# ระบบจัดการ PR & PO (PR-PO Management System)

ระบบจัดการใบขอซื้อ (Purchase Requisition - PR) และใบสั่งซื้อ (Purchase Order - PO) ที่ครบวงจร พัฒนาด้วยเทคโนโลยีที่ทันสมัย

## 🚀 เทคโนโลยีที่ใช้

### Backend
- **Node.js** + **Express** + **TypeScript**
- **Prisma ORM** + **SQLite**
- **JWT Authentication**
- **RESTful API**

### Frontend
- **React 18** + **TypeScript**
- **Vite** (Build Tool)
- **Tailwind CSS** (Styling)
- **React Router** (Routing)
- **Zustand** (State Management)
- **React Hook Form** (Form Management)
- **Axios** (HTTP Client)

## 📋 คุณสมบัติ

- ✅ **จัดการใบขอซื้อ (PR)** - สร้าง, แก้ไข, อนุมัติ/ปฏิเสธ
- ✅ **จัดการใบสั่งซื้อ (PO)** - สร้าง, ส่งให้ผู้จำหน่าย, ติดตามสถานะ
- ✅ **ระบบอนุมัติ** - Workflow การอนุมัติ PR
- ✅ **จัดการผู้จำหน่าย** - CRUD ผู้จำหน่าย
- ✅ **จัดการรายการสินค้า** - CRUD สินค้า
- ✅ **Dashboard** - ภาพรวมระบบ
- ✅ **Authentication & Authorization** - ระบบเข้าสู่ระบบและสิทธิ์
- ✅ **Responsive Design** - รองรับทั้ง Desktop และ Mobile

## 🛠️ การติดตั้งและใช้งาน

### วิธีที่ 1: ใช้ Docker (แนะนำ)

#### ติดตั้ง Docker และ Docker Compose
- ติดตั้ง [Docker Desktop](https://www.docker.com/products/docker-desktop) หรือ Docker Engine + Docker Compose

#### 1. Clone โปรเจกต์
```bash
git clone <repository-url>
cd pr-po-management
```

#### 2. สร้างไฟล์ `.env`

**Windows (PowerShell):**
```powershell
.\create-env-files.ps1
```

**Linux/Mac:**
```bash
chmod +x create-env-files.sh
./create-env-files.sh
```

**หรือสร้างด้วยตัวเอง:**
```bash
# สำหรับ Docker
cp .docker.env.example .env

# สำหรับ Local Development (ถ้าไม่ใช้ Docker)
cp server/.env.example server/.env
```

**หมายเหตุ**: ไฟล์ `.env` จะไม่ถูก commit ลง Git (อยู่ใน .gitignore)
แก้ไขค่า `JWT_SECRET` ในไฟล์ `.env` (สำคัญสำหรับ production)

#### 3. รันด้วย Docker Compose

**Production Mode:**
```bash
# Build และ start containers
docker-compose up -d --build

# Initialize database (migrate + seed)
docker-compose exec server npm run prisma:migrate
docker-compose exec server npm run prisma:seed
```

**Development Mode (Hot Reload):**
```bash
# Build และ start containers
docker-compose -f docker-compose.dev.yml up -d --build

# Initialize database (migrate + seed)
docker-compose -f docker-compose.dev.yml exec server npm run prisma:migrate
docker-compose -f docker-compose.dev.yml exec server npm run prisma:seed
```

#### 4. เข้าถึงระบบ
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **API Health Check**: http://localhost:3001/api/health

#### 5. คำสั่ง Docker ที่มีประโยชน์

```bash
# ดู logs
docker-compose logs -f

# ดู logs เฉพาะ server
docker-compose logs -f server

# หยุด containers
docker-compose down

# หยุด containers และลบ volumes
docker-compose down -v

# Restart containers
docker-compose restart

# เปิด shell ใน container
docker-compose exec server sh
docker-compose exec client sh

# ใช้งาน Makefile (ถ้ามี)
make up          # Start production
make up-dev      # Start development
make down        # Stop
make logs        # View logs
make seed        # Seed database
make migrate     # Run migrations
make init-db     # Migrate + Seed
make clean       # Remove everything
```

### วิธีที่ 2: รันแบบ Local (ไม่ใช้ Docker)

#### 1. ติดตั้ง dependencies

**Root:**
```bash
npm run install:all
```

หรือติดตั้งแยก:

**Backend:**
```bash
cd server
npm install
```

**Frontend:**
```bash
cd client
npm install
```

#### 2. ตั้งค่า Database

**Backend:**
```bash
cd server

# Copy .env.example to .env
cp .env.example .env

# Generate Prisma Client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database (optional)
npm run prisma:seed
```

#### 3. รันแอปพลิเคชัน

**Development Mode:**

Terminal 1 (Backend):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend):
```bash
cd client
npm run dev
```

**Production Mode:**

Terminal 1 (Backend):
```bash
cd server
npm run build
npm start
```

Terminal 2 (Frontend):
```bash
cd client
npm run build
npm run preview
```

## 👥 บัญชีผู้ใช้ตัวอย่าง

เมื่อ seed database แล้ว คุณสามารถใช้บัญชีเหล่านี้:

| บทบาท | อีเมล | รหัสผ่าน |
|--------|-------|----------|
| Admin | admin@example.com | password123 |
| Manager | manager@example.com | password123 |
| Procurement | procurement@example.com | password123 |
| Employee | employee@example.com | password123 |

## 🔐 บทบาทและสิทธิ์

- **ADMIN** - สิทธิ์เต็ม (จัดการทุกอย่าง)
- **MANAGER** - อนุมัติ/ปฏิเสธ PR, ดูข้อมูลทั้งหมด
- **PROCUREMENT** - สร้างและจัดการ PO, จัดการ Supplier และ Item
- **EMPLOYEE** - สร้างและดู PR ของตัวเองเท่านั้น

## 📁 โครงสร้างโปรเจกต์

```
pr-po-management/
├── server/                 # Backend
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── middleware/    # Auth middleware
│   │   └── scripts/       # Seed script
│   ├── prisma/
│   │   └── schema.prisma  # Database schema
│   ├── Dockerfile
│   └── package.json
├── client/                 # Frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── pages/         # Page components
│   │   ├── store/         # Zustand stores
│   │   └── lib/           # Utilities
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml      # Production Docker Compose
├── docker-compose.dev.yml  # Development Docker Compose
└── README.md
```

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - เข้าสู่ระบบ
- `GET /api/auth/me` - ข้อมูลผู้ใช้ปัจจุบัน

### PR (Purchase Requisition)
- `GET /api/prs` - รายการ PR
- `GET /api/prs/:id` - ดูรายละเอียด PR
- `POST /api/prs` - สร้าง PR
- `PUT /api/prs/:id` - แก้ไข PR
- `POST /api/prs/:id/submit` - ส่ง PR เพื่ออนุมัติ
- `POST /api/prs/:id/approve` - อนุมัติ/ปฏิเสธ PR

### PO (Purchase Order)
- `GET /api/pos` - รายการ PO
- `GET /api/pos/:id` - ดูรายละเอียด PO
- `POST /api/pos` - สร้าง PO
- `PUT /api/pos/:id` - แก้ไข PO
- `POST /api/pos/:id/send` - ส่ง PO ให้ผู้จำหน่าย
- `POST /api/pos/:id/accept` - รับ/ปฏิเสธ PO

### Suppliers
- `GET /api/suppliers` - รายการผู้จำหน่าย
- `GET /api/suppliers/:id` - ดูรายละเอียด
- `POST /api/suppliers` - สร้างผู้จำหน่าย
- `PUT /api/suppliers/:id` - แก้ไขผู้จำหน่าย
- `DELETE /api/suppliers/:id` - ลบผู้จำหน่าย

### Items
- `GET /api/items` - รายการสินค้า
- `GET /api/items/:id` - ดูรายละเอียด
- `POST /api/items` - สร้างสินค้า
- `PUT /api/items/:id` - แก้ไขสินค้า
- `DELETE /api/items/:id` - ลบสินค้า

### Dashboard
- `GET /api/dashboard/stats` - สถิติภาพรวม

## 🐛 การแก้ปัญหา

### Database migration ไม่ทำงาน
```bash
# ลบ database และ migrations
rm -rf server/prisma/dev.db server/prisma/migrations

# สร้าง migration ใหม่
cd server
npm run prisma:migrate
```

### Port ถูกใช้งานแล้ว
แก้ไข ports ใน `docker-compose.yml`:
```yaml
ports:
  - "3002:3001"  # เปลี่ยน port ด้านซ้าย
```

### Prisma Client ไม่ถูก generate
```bash
cd server
npm run prisma:generate
```

## 📝 License

MIT

## 👨‍💻 ผู้พัฒนา

สร้างด้วย ❤️ โดยใช้เทคโนโลยีที่ทันสมัย

