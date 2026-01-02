# Environment Variables Setup

คู่มือการตั้งค่า Environment Variables สำหรับระบบ PR-PO Management

## 📁 ไฟล์ Environment Variables

### 1. `server/.env` (สำหรับ Local Development)
ไฟล์นี้ใช้เมื่อรัน server แบบ local (ไม่ใช้ Docker)

```env
JWT_SECRET=dev-secret-key-change-in-production-use-strong-random-string
DATABASE_URL=file:./prisma/dev.db
PORT=3001
NODE_ENV=development
```

### 2. `.env` (สำหรับ Docker)
ไฟล์นี้ใช้เมื่อรันด้วย Docker Compose

```env
JWT_SECRET=dev-secret-key-change-in-production-use-strong-random-string
DATABASE_URL=file:./prisma/dev.db
PORT=3001
NODE_ENV=development
```

## 🔧 Environment Variables

### JWT_SECRET
- **คำอธิบาย**: Secret key สำหรับ JWT token signing
- **Default**: `dev-secret-key-change-in-production`
- **Production**: ควรเปลี่ยนเป็นค่าที่ปลอดภัยและสุ่ม
- **วิธีสร้าง Secret Key ที่ปลอดภัย**:
  ```bash
  # Linux/Mac
  openssl rand -base64 32
  
  # หรือใช้ Node.js
  node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
  ```

### DATABASE_URL
- **คำอธิบาย**: Connection string สำหรับฐานข้อมูล
- **SQLite (Development)**: `file:./prisma/dev.db`
- **PostgreSQL (Production)**: `postgresql://user:password@localhost:5432/pr_po_db?schema=public`
- **MySQL (Production)**: `mysql://user:password@localhost:3306/pr_po_db`

### PORT
- **คำอธิบาย**: Port ที่ server จะรัน
- **Default**: `3001`
- **Development**: 3001
- **Production**: ควรใช้ environment variable หรือกำหนดใน docker-compose

### NODE_ENV
- **คำอธิบาย**: Environment mode
- **ค่าได้**: `development` | `production`
- **Default**: `development`

## 🚀 การใช้งาน

### Local Development (ไม่ใช้ Docker)

1. คัดลอกไฟล์ `.env.example`:
   ```bash
   cd server
   cp .env.example .env
   ```

2. แก้ไขค่าต่างๆ ตามต้องการ:
   ```bash
   # แก้ไขด้วย editor ที่คุณชอบ
   nano .env
   # หรือ
   code .env
   ```

3. รัน server:
   ```bash
   npm run dev
   ```

### Docker Development

1. สร้างไฟล์ `.env` ที่ root ของโปรเจกต์:
   ```bash
   cp .docker.env.example .env
   ```

2. แก้ไขค่าต่างๆ ตามต้องการ

3. รันด้วย Docker:
   ```bash
   docker-compose -f docker-compose.dev.yml up -d
   ```

### Docker Production

1. สร้างไฟล์ `.env` ที่ root:
   ```bash
   cp .docker.env.example .env
   ```

2. **สำคัญ**: เปลี่ยน JWT_SECRET เป็นค่าที่ปลอดภัย:
   ```env
   JWT_SECRET=<generate-strong-random-string>
   ```

3. ตั้งค่า NODE_ENV เป็น production:
   ```env
   NODE_ENV=production
   ```

4. รันด้วย Docker:
   ```bash
   docker-compose up -d
   ```

## 🔐 Security Best Practices

### Development
- ใช้ secret key ง่ายๆ ได้ แต่ควรเปลี่ยนเป็นค่าที่แตกต่างจาก production
- ไฟล์ `.env` ควรอยู่ใน `.gitignore` (มีอยู่แล้ว)

### Production
1. **ใช้ JWT_SECRET ที่ปลอดภัย**:
   ```bash
   # สร้าง random secret key
   openssl rand -base64 32
   ```

2. **อย่า commit .env ลง Git**:
   - ตรวจสอบว่า `.env` อยู่ใน `.gitignore`
   - ใช้ `.env.example` เป็น template แทน

3. **ใช้ Environment Variables ของระบบ**:
   - ใน production server (เช่น VPS, Cloud) ใช้ environment variables ของระบบ
   - ใน Docker, ใช้ Docker secrets หรือ environment variables

4. **เปลี่ยน Database URL**:
   - ใช้ PostgreSQL หรือ MySQL แทน SQLite ใน production
   - เก็บ credentials อย่างปลอดภัย

## 📝 ตัวอย่าง Production Setup

### PostgreSQL Database

```env
# .env (Production)
JWT_SECRET=<strong-random-secret-key>
DATABASE_URL=postgresql://prpo_user:secure_password@db_host:5432/prpo_db?schema=public
PORT=3001
NODE_ENV=production
```

### Docker Production with Secrets

```yaml
# docker-compose.yml
services:
  server:
    environment:
      - JWT_SECRET_FILE=/run/secrets/jwt_secret
    secrets:
      - jwt_secret

secrets:
  jwt_secret:
    external: true
```

## 🐛 Troubleshooting

### Problem: JWT token ไม่ทำงาน
- **สาเหตุ**: JWT_SECRET ไม่ตรงกันหรือไม่ถูกต้อง
- **แก้ไข**: ตรวจสอบว่า JWT_SECRET ใน `.env` ตรงกันทุกที่

### Problem: Database connection failed
- **สาเหตุ**: DATABASE_URL ไม่ถูกต้อง
- **แก้ไข**: ตรวจสอบ path ของ database file หรือ connection string

### Problem: Port already in use
- **สาเหตุ**: Port 3001 ถูกใช้งานอยู่แล้ว
- **แก้ไข**: เปลี่ยน PORT ใน `.env` เป็น port อื่น

## 📚 ดูเพิ่มเติม

- [Prisma Environment Variables](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference#environment-variables)
- [Node.js Environment Variables](https://nodejs.org/en/learn/command-line/how-to-read-environment-variables-from-nodejs)
- [Docker Environment Variables](https://docs.docker.com/compose/environment-variables/)

