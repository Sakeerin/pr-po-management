import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create users
  const hashedPassword = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: hashedPassword,
      name: 'ผู้ดูแลระบบ',
      role: 'ADMIN',
      department: 'IT'
    }
  });

  const manager = await prisma.user.upsert({
    where: { email: 'manager@example.com' },
    update: {},
    create: {
      email: 'manager@example.com',
      password: hashedPassword,
      name: 'ผู้จัดการ',
      role: 'MANAGER',
      department: 'Management'
    }
  });

  const procurement = await prisma.user.upsert({
    where: { email: 'procurement@example.com' },
    update: {},
    create: {
      email: 'procurement@example.com',
      password: hashedPassword,
      name: 'เจ้าหน้าที่จัดซื้อ',
      role: 'PROCUREMENT',
      department: 'Procurement'
    }
  });

  const employee = await prisma.user.upsert({
    where: { email: 'employee@example.com' },
    update: {},
    create: {
      email: 'employee@example.com',
      password: hashedPassword,
      name: 'พนักงาน',
      role: 'EMPLOYEE',
      department: 'Sales'
    }
  });

  // Create suppliers
  const supplier1 = await prisma.supplier.upsert({
    where: { code: 'SUP001' },
    update: {},
    create: {
      code: 'SUP001',
      name: 'บริษัท อุปกรณ์สำนักงาน จำกัด',
      email: 'contact@office-supply.com',
      phone: '02-123-4567',
      address: '123 ถนนสุขุมวิท กรุงเทพฯ',
      taxId: '1234567890123',
      contactPerson: 'คุณสมชาย'
    }
  });

  const supplier2 = await prisma.supplier.upsert({
    where: { code: 'SUP002' },
    update: {},
    create: {
      code: 'SUP002',
      name: 'บริษัท เทคโนโลยี จำกัด',
      email: 'sales@tech.com',
      phone: '02-987-6543',
      address: '456 ถนนรัชดาภิเษก กรุงเทพฯ',
      taxId: '9876543210987',
      contactPerson: 'คุณสมหญิง'
    }
  });

  // Create items
  const item1 = await prisma.item.upsert({
    where: { code: 'ITEM001' },
    update: {},
    create: {
      code: 'ITEM001',
      name: 'กระดาษ A4',
      description: 'กระดาษ A4 80 แกรม',
      unit: 'รีม',
      category: 'สำนักงาน'
    }
  });

  const item2 = await prisma.item.upsert({
    where: { code: 'ITEM002' },
    update: {},
    create: {
      code: 'ITEM002',
      name: 'ปากกาเจล',
      description: 'ปากกาเจล สีน้ำเงิน',
      unit: 'ด้าม',
      category: 'สำนักงาน'
    }
  });

  const item3 = await prisma.item.upsert({
    where: { code: 'ITEM003' },
    update: {},
    create: {
      code: 'ITEM003',
      name: 'โน๊ตบุ๊ค',
      description: 'โน๊ตบุ๊ค 15 นิ้ว',
      unit: 'เครื่อง',
      category: 'อุปกรณ์ IT'
    }
  });

  console.log('✅ Seeding completed!');
  console.log('\n📋 Login credentials:');
  console.log('Admin: admin@example.com / password123');
  console.log('Manager: manager@example.com / password123');
  console.log('Procurement: procurement@example.com / password123');
  console.log('Employee: employee@example.com / password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

