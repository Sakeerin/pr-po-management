#!/bin/bash

# Script สำหรับสร้างไฟล์ .env ทั้งหมด

echo "📝 สร้างไฟล์ .env สำหรับ PR-PO Management System"
echo ""

# สร้างไฟล์ .env สำหรับ Docker (root)
if [ ! -f .env ]; then
    echo "สร้างไฟล์ .env (root) จาก .docker.env.example..."
    cp .docker.env.example .env
    echo "✅ สร้างไฟล์ .env (root) สำเร็จ"
else
    echo "⚠️  ไฟล์ .env (root) มีอยู่แล้ว ข้าม..."
fi

# สร้างไฟล์ .env สำหรับ server
if [ ! -f server/.env ]; then
    echo "สร้างไฟล์ server/.env จาก server/.env.example..."
    if [ -f server/.env.example ]; then
        cp server/.env.example server/.env
    else
        # สร้างไฟล์ .env สำหรับ server ถ้าไม่มี .env.example
        cat > server/.env << EOF
# JWT Secret Key
JWT_SECRET=dev-secret-key-change-in-production-use-strong-random-string

# Database URL (SQLite)
DATABASE_URL=file:./prisma/dev.db

# Server Port
PORT=3001

# Node Environment
NODE_ENV=development
EOF
    fi
    echo "✅ สร้างไฟล์ server/.env สำเร็จ"
else
    echo "⚠️  ไฟล์ server/.env มีอยู่แล้ว ข้าม..."
fi

echo ""
echo "✨ เสร็จสิ้น!"
echo ""
echo "📋 ไฟล์ที่สร้าง:"
echo "   - .env (root - สำหรับ Docker)"
echo "   - server/.env (สำหรับ Local Development)"
echo ""
echo "⚠️  หมายเหตุ:"
echo "   - ไฟล์ .env จะไม่ถูก commit ลง Git (อยู่ใน .gitignore)"
echo "   - สำหรับ Production ควรเปลี่ยน JWT_SECRET เป็นค่าที่ปลอดภัย"
echo "   - ใช้คำสั่ง: openssl rand -base64 32 เพื่อสร้าง JWT_SECRET ที่ปลอดภัย"
echo ""

