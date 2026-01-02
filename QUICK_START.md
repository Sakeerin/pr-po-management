# 🚀 Quick Start Guide

คู่มือเริ่มต้นใช้งานระบบ PR-PO Management อย่างรวดเร็ว

## 📋 Prerequisites

- Docker Desktop หรือ Docker Engine + Docker Compose
- Git (สำหรับ clone repository)

## ⚡ Quick Start (5 นาที)

### 1. Clone โปรเจกต์
```bash
git clone <repository-url>
cd pr-po-management
```

### 2. สร้างไฟล์ .env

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

# สำหรับ Local Development
cp server/.env.example server/.env
```

### 3. รันด้วย Docker

**Development Mode (แนะนำสำหรับการพัฒนา):**
```bash
# Build และ start
docker-compose -f docker-compose.dev.yml up -d --build

# Initialize database
docker-compose -f docker-compose.dev.yml exec server npm run prisma:migrate
docker-compose -f docker-compose.dev.yml exec server npm run prisma:seed
```

**Production Mode:**
```bash
# Build และ start
docker-compose up -d --build

# Initialize database
docker-compose exec server npm run prisma:migrate
docker-compose exec server npm run prisma:seed
```

### 4. เข้าถึงระบบ

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Health Check**: http://localhost:3001/api/health

### 5. Login

ใช้บัญชีเหล่านี้:

| บทบาท | อีเมล | รหัสผ่าน |
|--------|-------|----------|
| Admin | admin@example.com | password123 |
| Manager | manager@example.com | password123 |
| Procurement | procurement@example.com | password123 |
| Employee | employee@example.com | password123 |

## 🛠️ คำสั่งที่ใช้บ่อย

### ดู Logs
```bash
# Development
docker-compose -f docker-compose.dev.yml logs -f

# Production
docker-compose logs -f
```

### หยุด Containers
```bash
# Development
docker-compose -f docker-compose.dev.yml down

# Production
docker-compose down
```

### Restart Containers
```bash
# Development
docker-compose -f docker-compose.dev.yml restart

# Production
docker-compose restart
```

### ใช้ Makefile (ถ้ามี)
```bash
make up-dev      # Start development
make logs        # View logs
make down        # Stop containers
make seed        # Seed database
make init-db     # Migrate + Seed
```

## 📚 เอกสารเพิ่มเติม

- [README.md](./README.md) - คู่มือการใช้งานแบบละเอียด
- [DOCKER_SETUP.md](./DOCKER_SETUP.md) - คู่มือ Docker แบบละเอียด
- [ENV_SETUP.md](./ENV_SETUP.md) - คู่มือ Environment Variables
- [SETUP_ENV.md](./SETUP_ENV.md) - คู่มือการสร้างไฟล์ .env

## 🐛 Troubleshooting

### Port ถูกใช้งานแล้ว
แก้ไข ports ใน `docker-compose.yml` หรือ `docker-compose.dev.yml`

### Database ไม่ทำงาน
```bash
# ลบ database และเริ่มใหม่
docker-compose down -v
rm -rf server/prisma/dev.db
docker-compose -f docker-compose.dev.yml up -d
docker-compose -f docker-compose.dev.yml exec server npm run prisma:migrate
docker-compose -f docker-compose.dev.yml exec server npm run prisma:seed
```

### Container ไม่เริ่มต้น
```bash
# ตรวจสอบ logs
docker-compose logs server
docker-compose logs client

# Rebuild
docker-compose build --no-cache
docker-compose up -d
```

## ✅ Checklist

- [ ] Docker ติดตั้งและทำงานแล้ว
- [ ] สร้างไฟล์ .env แล้ว
- [ ] Build และ start containers สำเร็จ
- [ ] Database migrate สำเร็จ
- [ ] Database seed สำเร็จ
- [ ] เข้าใช้งาน Frontend ได้ (http://localhost:3000)
- [ ] Login ได้สำเร็จ

## 🎉 พร้อมใช้งาน!

ตอนนี้คุณพร้อมใช้งานระบบ PR-PO Management แล้ว!

