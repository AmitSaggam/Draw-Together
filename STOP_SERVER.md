# How to Stop the Server

## Proper Way to Stop the Server

When the server is running, press:
- `Ctrl + C` in the terminal where the server is running
- This will gracefully shut down the server

## If Port is Already in Use

If you get the error `EADDRINUSE: address already in use :::3000`, follow these steps:

### Option 1: Kill the Process Using Port 3000 (Windows)

1. Find the process using port 3000:
```bash
netstat -ano | findstr :3000
```

2. Note the PID (Process ID) from the output

3. Kill the process:
```bash
taskkill /PID <PID> /F
```

Replace `<PID>` with the actual process ID.

### Option 2: Kill All Node.js Processes (Windows)

```bash
taskkill /IM node.exe /F
```

**Warning:** This will kill ALL Node.js processes, not just your server.

### Option 3: Use a Different Port

You can change the port by setting an environment variable:

**Windows PowerShell:**
```powershell
$env:PORT=3001
npm start
```

**Windows Command Prompt:**
```cmd
set PORT=3001
npm start
```

Then access the app at `http://localhost:3001`

### Option 4: Change Port in Code

Edit `server/server.ts` and change:
```typescript
const PORT = process.env.PORT || 3000;
```
to:
```typescript
const PORT = process.env.PORT || 3001;
```

Then rebuild and restart.

## Quick Script to Kill Port 3000 (Windows)

Create a file `kill-port.ps1`:
```powershell
$port = 3000
$process = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
if ($process) {
    $pid = $process.OwningProcess
    Stop-Process -Id $pid -Force
    Write-Host "Killed process $pid on port $port"
} else {
    Write-Host "No process found on port $port"
}
```

Run it with:
```powershell
powershell -ExecutionPolicy Bypass -File kill-port.ps1
```

