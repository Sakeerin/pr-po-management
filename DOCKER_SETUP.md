# Docker Setup Guide

คู่มือการใช้งาน Docker สำหรับระบบ PR-PO Management

## 📦 ไฟล์ที่เกี่ยวข้อง

- `docker-compose.yml` - Production configuration
- `docker-compose.dev.yml` - Development configuration (Hot reload)
- `server/Dockerfile` - Production Dockerfile สำหรับ Server
- `server/Dockerfile.dev` - Development Dockerfile สำหรับ Server
- `client/Dockerfile` - Production Dockerfile สำหรับ Client
- `client/Dockerfile.dev` - Development Dockerfile สำหรับ Client

## 🚀 Quick Start

### Production Mode

```bash
# 1. Build และ start containers
docker-compose up -d --build

# 2. Initialize database
docker-compose exec server npm run prisma:migrate
docker-compose exec server npm run prisma:seed

# 3. เปิด browser
# Frontend: http://localhost:3000
# Backend: http://localhost:3001
```

### Development Mode (Hot Reload)

```bash
# 1. Build และ start containers
docker-compose -f docker-compose.dev.yml up -d --build

# 2. Initialize database
docker-compose -f docker-compose.dev.yml exec server npm run prisma:migrate
docker-compose -f docker-compose.dev.yml exec server npm run prisma:seed

# 3. เปิด browser
# Frontend: http://localhost:3000 (Hot reload enabled)
# Backend: http://localhost:3001 (Hot reload enabled)
```

## 📋 คำสั่งที่ใช้บ่อย

### ใช้ docker-compose

```bash
# Production
docker-compose up -d              # Start in background
docker-compose up                 # Start with logs
docker-compose down               # Stop containers
docker-compose restart            # Restart containers
docker-compose logs -f            # View logs
docker-compose logs -f server     # View server logs only
docker-compose ps                 # View running containers

# Development
docker-compose -f docker-compose.dev.yml up -d
docker-compose -f docker-compose.dev.yml down
docker-compose -f docker-compose.dev.yml logs -f
```

### ใช้ Makefile (แนะนำ)

```bash
make build        # Build production images
make build-dev    # Build development images
make up           # Start production
make up-dev       # Start development
make down         # Stop all
make logs         # View logs
make logs-server  # View server logs
make logs-client  # View client logs
make shell-server # Open shell in server container
make shell-client # Open shell in client container
make migrate      # Run database migrations
make seed         # Seed database
make init-db      # Migrate + Seed
make clean        # Remove everything
```

## 🔧 Database Management

### Run Migrations

```bash
# Production
docker-compose exec server npm run prisma:migrate

# Development
docker-compose -f docker-compose.dev.yml exec server npm run prisma:migrate
```

### Seed Database

```bash
# Production
docker-compose exec server npm run prisma:seed

# Development
docker-compose -f docker-compose.dev.yml exec server npm run prisma:seed
```

### Open Prisma Studio

```bash
# Production
docker-compose exec server npm run prisma:studio

# Development
docker-compose -f docker-compose.dev.yml exec server npm run prisma:studio
```

## 🔍 Troubleshooting

### Container ไม่เริ่มต้น

```bash
# ตรวจสอบ logs
docker-compose logs server
docker-compose logs client

# ตรวจสอบสถานะ containers
docker-compose ps

# Restart containers
docker-compose restart
```

### Database ไม่ทำงาน

```bash
# ลบ database และเริ่มใหม่
docker-compose down -v
rm -rf server/prisma/dev.db server/prisma/dev.db-journal
docker-compose up -d
docker-compose exec server npm run prisma:migrate
docker-compose exec server npm run prisma:seed
```

### Port ถูกใช้งานแล้ว

แก้ไข ports ใน `docker-compose.yml`:

```yaml
services:
  server:
    ports:
      - "3002:3001"  # เปลี่ยน port ด้านซ้าย
  client:
    ports:
      - "3001:80"    # เปลี่ยน port ด้านซ้าย
```

### Rebuild images

```bash
# Rebuild without cache
docker-compose build --no-cache

# Rebuild และ start
docker-compose up -d --build
```

### Clear everything

```bash
# ลบ containers, volumes, และ images
docker-compose down -v --rmi all

# หรือใช้ make
make clean
```

## 📝 Environment Variables

สร้างไฟล์ `.env` จาก `.docker.env.example`:

```bash
cp .docker.env.example .env
```

แก้ไขค่าต่างๆ ใน `.env`:

```env
JWT_SECRET=your-secret-key-change-in-production
DATABASE_URL=file:./prisma/dev.db
PORT=3001
```

## 🏗️ Architecture

```
┌─────────────┐
│   Client    │  Port 3000
│  (React)    │
└──────┬──────┘
       │
       │ HTTP
       │
┌──────▼──────┐
│   Server    │  Port 3001
│  (Express)  │
└──────┬──────┘
       │
       │ SQLite
       │
┌──────▼──────┐
│  Database   │
│   (File)    │
└─────────────┘
```

## 🔐 Security Notes

1. **JWT_SECRET**: เปลี่ยนค่าใน production
2. **Database**: SQLite file จะถูกเก็บใน volume
3. **Ports**: ปิด port ที่ไม่จำเป็นใน production
4. **HTTPS**: ควรใช้ reverse proxy (เช่น Nginx) ใน production

## 📚 เพิ่มเติม

ดูข้อมูลเพิ่มเติมใน `README.md`

