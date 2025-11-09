# Quick Start Guide for VS Code

## Step-by-Step Instructions

### 1. Open Project in VS Code
- Open VS Code
- File → Open Folder
- Select the `flam` folder (or wherever you saved the project)
- The root folder should contain `package.json`

### 2. Open Terminal in VS Code
- Press `Ctrl + ` (backtick) to open terminal
- Or go to: Terminal → New Terminal
- **Make sure you're in the ROOT directory** (you should see `package.json` in the file explorer)

### 3. Install Dependencies
Run in the terminal (root directory):
```bash
npm install
```

### 4. Build the Project
Run in the terminal (root directory):
```bash
npm run build
```
This builds both server and client code.

### 5. Start the Server
Run in the terminal (root directory):
```bash
npm start
```

You should see:
```
Server running on http://localhost:3000
```

### 6. Open in Browser
- Open your web browser
- Go to: `http://localhost:3000`
- You should see the collaborative canvas application

### 7. Test with Multiple Users
- Open multiple browser windows/tabs
- Or use different browsers
- All users will see each other's drawings in real-time

## Important Notes

✅ **Run ALL commands in the ROOT directory** (where `package.json` is located)

❌ **DO NOT run commands in:**
- `server/` folder
- `client/` folder
- `dist/` folder
- `node_modules/` folder

## Project Structure

```
flam/                    ← ROOT DIRECTORY (run commands here)
├── package.json         ← Main package file
├── server/              ← Server code (TypeScript)
├── client/              ← Client code (TypeScript)
├── dist/                ← Compiled code (generated)
└── node_modules/        ← Dependencies (generated)
```

## Troubleshooting

### If you get "command not found" errors:
- Make sure you're in the root directory
- Check that `package.json` exists in the current directory
- Run: `pwd` (Mac/Linux) or `cd` (Windows) to check current directory

### If build fails:
- Make sure you ran `npm install` first
- Check that TypeScript is installed: `npm list typescript`
- Try deleting `node_modules` and `dist` folders, then run `npm install` again

### If server doesn't start:
- Check that port 3000 is not already in use
- Try changing the port in `server/server.ts` or set `PORT` environment variable
- Check the terminal for error messages

## Development Mode

For development with auto-reload:
```bash
npm run dev
```

This will:
- Watch for file changes
- Rebuild automatically
- Restart the server on changes

## Stopping the Server

- Press `Ctrl + C` in the terminal to stop the server

