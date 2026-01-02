# PowerShell Script สำหรับสร้างไฟล์ .env ทั้งหมด

Write-Host "สร้างไฟล์ .env สำหรับ PR-PO Management System" -ForegroundColor Cyan
Write-Host ""

$envRootContent = "# JWT Secret Key`nJWT_SECRET=dev-secret-key-change-in-production-use-strong-random-string`n`n# Database URL (SQLite)`nDATABASE_URL=file:./prisma/dev.db`n`n# Server Port`nPORT=3001`n`n# Node Environment`nNODE_ENV=development`n"

$envServerContent = "# JWT Secret Key`nJWT_SECRET=dev-secret-key-change-in-production-use-strong-random-string`n`n# Database URL (SQLite)`nDATABASE_URL=file:./prisma/dev.db`n`n# Server Port`nPORT=3001`n`n# Node Environment`nNODE_ENV=development`n"

# Function to write file without BOM
function Write-FileNoBOM {
    param(
        [string]$FilePath,
        [string]$Content
    )
    $utf8NoBom = New-Object System.Text.UTF8Encoding $false
    [System.IO.File]::WriteAllText($FilePath, $Content, $utf8NoBom)
}

# สร้างไฟล์ .env สำหรับ Docker (root)
if (-not (Test-Path ".env")) {
    Write-Host "สร้างไฟล์ .env (root)..." -ForegroundColor Yellow
    if (Test-Path ".docker.env.example") {
        $content = Get-Content ".docker.env.example" -Raw
        Write-FileNoBOM ".env" $content
        Write-Host "OK สร้างไฟล์ .env (root) สำเร็จ" -ForegroundColor Green
    } else {
        Write-FileNoBOM ".env" $envRootContent
        Write-Host "OK สร้างไฟล์ .env (root) สำเร็จ" -ForegroundColor Green
    }
} else {
    Write-Host "ไฟล์ .env (root) มีอยู่แล้ว ข้าม..." -ForegroundColor Yellow
}

# สร้างไฟล์ .env สำหรับ server
if (-not (Test-Path "server\.env")) {
    Write-Host "สร้างไฟล์ server/.env..." -ForegroundColor Yellow
    if (Test-Path "server\.env.example") {
        $content = Get-Content "server\.env.example" -Raw
        Write-FileNoBOM "server\.env" $content
        Write-Host "OK สร้างไฟล์ server/.env สำเร็จ" -ForegroundColor Green
    } else {
        Write-FileNoBOM "server\.env" $envServerContent
        Write-Host "OK สร้างไฟล์ server/.env สำเร็จ" -ForegroundColor Green
    }
} else {
    Write-Host "ไฟล์ server/.env มีอยู่แล้ว ข้าม..." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "เสร็จสิ้น!" -ForegroundColor Green
Write-Host ""
Write-Host "ไฟล์ที่สร้าง:" -ForegroundColor Cyan
Write-Host "  - .env (root - สำหรับ Docker)"
Write-Host "  - server/.env (สำหรับ Local Development)"
Write-Host ""
Write-Host "หมายเหตุ:" -ForegroundColor Yellow
Write-Host "  - ไฟล์ .env จะไม่ถูก commit ลง Git (อยู่ใน .gitignore)"
Write-Host "  - สำหรับ Production ควรเปลี่ยน JWT_SECRET เป็นค่าที่ปลอดภัย"
Write-Host ""
