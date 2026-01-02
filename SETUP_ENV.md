# 🔧 คู่มือการสร้างไฟล์ .env

## วิธีที่ 1: ใช้ Script (แนะนำ)

### Windows (PowerShell)
```powershell
.\create-env-files.ps1
```

### Linux/Mac
```bash
chmod +x create-env-files.sh
./create-env-files.sh
```

## วิธีที่ 2: สร้างด้วยตัวเอง

### สำหรับ Docker (Root)

สร้างไฟล์ `.env` ที่ root ของโปรเจกต์:

```bash
# Windows (PowerShell/CMD)
copy .docker.env.example .env

# Linux/Mac
cp .docker.env.example .env
```

หรือสร้างใหม่:

```env
# JWT Secret Key
JWT_SECRET=dev-secret-key-change-in-production-use-strong-random-string

# Database URL (SQLite)
DATABASE_URL=file:./prisma/dev.db

# Server Port
PORT=3001

# Node Environment
NODE_ENV=development
```

### สำหรับ Local Development (Server)

สร้างไฟล์ `server/.env`:

```bash
# Windows (PowerShell/CMD)
cd server
copy .env.example .env

# Linux/Mac
cd server
cp .env.example .env
```

หรือสร้างใหม่:

```env
# JWT Secret Key
JWT_SECRET=dev-secret-key-change-in-production-use-strong-random-string

# Database URL (SQLite)
DATABASE_URL=file:./prisma/dev.db

# Server Port
PORT=3001

# Node Environment
NODE_ENV=development
```

## 📝 เนื้อหาของไฟล์ .env

### Root `.env` (สำหรับ Docker)

```env
# JWT Secret Key (change this in production!)
JWT_SECRET=dev-secret-key-change-in-production-use-strong-random-string

# Database URL (for SQLite)
DATABASE_URL=file:./prisma/dev.db

# Server Port
PORT=3001

# Node Environment
NODE_ENV=development
```

### `server/.env` (สำหรับ Local Development)

```env
# JWT Secret Key (change this in production!)
JWT_SECRET=dev-secret-key-change-in-production-use-strong-random-string

# Database URL (for SQLite)
DATABASE_URL=file:./prisma/dev.db

# Server Port
PORT=3001

# Node Environment
NODE_ENV=development
```

## 🔐 สร้าง JWT Secret Key ที่ปลอดภัย

### Windows (PowerShell)
```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

### Linux/Mac
```bash
openssl rand -base64 32
```

### Node.js
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## ⚠️ ข้อควรระวัง

1. **ไฟล์ `.env` จะไม่ถูก commit ลง Git** (อยู่ใน `.gitignore`)
2. **สำหรับ Production** ควรเปลี่ยน `JWT_SECRET` เป็นค่าที่ปลอดภัย
3. **อย่าแชร์ไฟล์ `.env`** ที่มีค่าจริงกับผู้อื่น
4. ใช้ไฟล์ `.env.example` เป็น template แทน

## 📚 ดูเพิ่มเติม

- [ENV_SETUP.md](./ENV_SETUP.md) - คู่มือละเอียดเกี่ยวกับ Environment Variables
- [README.md](./README.md) - คู่มือการติดตั้งและใช้งาน

