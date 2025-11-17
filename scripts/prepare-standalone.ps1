Write-Host "`n Standalone deployment paketi hazırlanıyor...`n" -ForegroundColor Cyan

$projectRoot = "D:\mu\gpt-hesap-yonetim-sistemi"
$standaloneDir = "$projectRoot\.next\standalone"

Write-Host " Static files kopyalanıyor..." -ForegroundColor Yellow
Copy-Item -Path "$projectRoot\.next\static" -Destination "$standaloneDir\.next\static" -Recurse -Force -ErrorAction SilentlyContinue
Write-Host " Static files kopyalandı" -ForegroundColor Green

Write-Host " Public assets kopyalanıyor..." -ForegroundColor Yellow
Copy-Item -Path "$projectRoot\public" -Destination "$standaloneDir\public" -Recurse -Force -ErrorAction SilentlyContinue
Write-Host " Public assets kopyalandı" -ForegroundColor Green

Write-Host " Environment variables kopyalanıyor..." -ForegroundColor Yellow
Copy-Item -Path "$projectRoot\.env.local" -Destination "$standaloneDir\.env.local" -Force -ErrorAction SilentlyContinue
Write-Host " .env.local kopyalandı" -ForegroundColor Green

Write-Host "`n Standalone deployment paketi hazır!" -ForegroundColor Green
Write-Host "`nKonum: $standaloneDir" -ForegroundColor Cyan
