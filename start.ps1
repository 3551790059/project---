Write-Host "=============================================="
Write-Host "Project Management System Startup Script"
Write-Host "=============================================="
Write-Host ""

# Get current directory
$currentDir = $PWD.Path

# Get active LAN IPv4
$defaultRoute = Get-NetRoute -DestinationPrefix "0.0.0.0/0" | Select-Object -First 1
$localIP = $null

if ($defaultRoute) {
    $interfaceIndex = $defaultRoute.InterfaceIndex
    $localIP = (Get-NetIPAddress -InterfaceIndex $interfaceIndex -AddressFamily IPv4).IPAddress
}

if (-not $localIP) {
    $localIP = (Get-WmiObject -Class Win32_NetAdapterConfiguration | Where-Object { $_.IPEnabled -eq $true -and $_.IPAddress -notlike '127.*' } | Select-Object -First 1).IPAddress[0]
}

# Start backend
Write-Host "Starting Backend Server..."
$backendProcess = Start-Process node -ArgumentList "backend\index.js" -WorkingDirectory $currentDir -NoNewWindow -PassThru
Start-Sleep -Seconds 3

# Start frontend
Write-Host "Starting Frontend Server..."
Set-Location "$currentDir\frontend"

# Display addresses
Write-Host ""
Write-Host "=============================================="
Write-Host "Local Access:    http://127.0.0.1:5176"
Write-Host "LAN Access:      http://$($localIP):5176"
Write-Host "=============================================="
Write-Host ""


$browserOpened = $false
if (-not $browserOpened) {
    Start-Process "http://$($localIP):5176"
    $browserOpened = $true
}

npm run dev -- --host 0.0.0.0

# Cleanup backend
if ($backendProcess) {
    Stop-Process -Id $backendProcess.Id -Force
}