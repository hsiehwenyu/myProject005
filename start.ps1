# 家庭 3C 資源借用管理系統 - 啟動腳本
Write-Host "啟動 3C 借用管理系統..." -ForegroundColor Cyan

# 啟動 Backend
$backend = Start-Process -FilePath "node" -ArgumentList "server.js" `
  -WorkingDirectory "$PSScriptRoot\backend" `
  -PassThru -NoNewWindow

Write-Host "Backend 已啟動 (PID: $($backend.Id)) -> http://localhost:3001" -ForegroundColor Green

Start-Sleep -Seconds 2

# 啟動 Frontend
$frontend = Start-Process -FilePath "npm" -ArgumentList "run", "dev" `
  -WorkingDirectory "$PSScriptRoot\frontend" `
  -PassThru -NoNewWindow

Write-Host "Frontend 已啟動 (PID: $($frontend.Id)) -> http://localhost:5173" -ForegroundColor Green
Write-Host ""
Write-Host "按 Ctrl+C 停止所有服務" -ForegroundColor Yellow
Write-Host ""
Write-Host "預設帳號：" -ForegroundColor Cyan
Write-Host "  管理者：admin / admin123"
Write-Host "  成員：  member1 / member123"

try {
  Wait-Process -Id $backend.Id
} finally {
  if (!$backend.HasExited) { $backend.Kill() }
  if (!$frontend.HasExited) { $frontend.Kill() }
  Write-Host "服務已停止" -ForegroundColor Red
}
