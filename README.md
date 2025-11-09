# 🎨 Draw Together - Collaborative Canvas

A modern, multi-user collaborative drawing application with real-time synchronization using WebSockets and HTML5 Canvas. Features a beautiful, animated UI with smooth interactions and modern design.

## ✨ Features

### Core Functionality
- **Real-time Drawing**: See other users' drawings as they draw in real-time with smooth synchronization
- **Multiple Tools**: Brush and eraser with adjustable stroke width (1-50px)
- **Color Selection**: Full color picker for custom drawing colors
- **User Indicators**: See where other users are currently drawing with animated cursor positions
- **Global Undo/Redo**: Undo and redo operations work across all users in real-time
- **User Management**: See who's online with color-coded user avatars and real-time updates
- **Mobile Support**: Touch events for drawing on mobile devices and tablets

### UI/UX Features
- **Modern Design**: Beautiful gradient backgrounds, smooth animations, and polished interface
- **Interactive Elements**: Hover effects, ripple animations, and smooth transitions
- **Responsive Layout**: Works seamlessly on desktop and mobile devices
- **Visual Feedback**: Animated connection status, pulsing user indicators, and interactive buttons
- **Accessibility**: Keyboard navigation support and focus indicators

## 🚀 Quick Start

### Prerequisites

- **Node.js** (v14 or higher)
- **npm** (v6 or higher)

### Installation & Setup

1. **Clone the repository:**
```bash
git clone <repository-url>
cd collaborative-canvas
```

2. **Install dependencies:**
```bash
npm install
```

3. **Build the project:**
```bash
npm run build
```

4. **Start the server:**
```bash
npm start
```

The server will start on `http://localhost:3000` (or the PORT environment variable if set).

5. **Open in browser:**
   - Navigate to `http://localhost:3000`
   - The app will automatically connect and join the default room

### Development Mode

For development with auto-reload:
```bash
npm run dev
```

## 🧪 Testing with Multiple Users

1. **Start the server** (see Setup Instructions above)

2. **Open multiple browser windows/tabs:**
   - Open `http://localhost:3000` in multiple browser windows
   - Or use different browsers (Chrome, Firefox, Safari, Edge)
   - Or use incognito/private windows for separate sessions

3. **Join the room:**
   - Enter a name in each window (or use the default "User")
   - Click "Join Room" button (or it will auto-join on page load)
   - All users will be in the same "default" room

4. **Test real-time collaboration:**
   - Draw on one window and see it appear in real-time on other windows
   - Move your mouse to see animated cursor indicators on other users' screens
   - Try different colors and stroke widths
   - Test undo/redo functionality (works globally)
   - Test the eraser tool
   - Clear the canvas and see it update for all users

5. **Test user management:**
   - See other users in the "Online Users" list with color-coded avatars
   - Each user gets a unique color automatically assigned
   - When a user leaves, they disappear from the list
   - User cursors are visible in real-time on the canvas

## 📁 Project Structure

```
collaborative-canvas/
├── client/
│   ├── index.html          # Main HTML file
│   ├── style.css           # Modern CSS with animations
│   ├── canvas.ts           # Canvas drawing logic
│   ├── websocket.ts        # WebSocket client communication
│   ├── main.ts             # App initialization and UI handlers
│   └── socketio.d.ts       # TypeScript definitions for Socket.io
├── server/
│   ├── server.ts           # Express + Socket.io server
│   ├── rooms.ts            # Room and user management
│   └── drawing-state.ts    # Canvas state management
├── dist/                   # Compiled JavaScript (generated)
├── .vscode/                # VS Code settings
├── package.json
├── tsconfig.json           # Base TypeScript config
├── tsconfig.client.json    # Client TypeScript config (ES modules)
├── tsconfig.server.json    # Server TypeScript config (CommonJS)
├── README.md
├── ARCHITECTURE.md         # Detailed architecture documentation
├── QUICK_START.md          # Quick start guide
└── DEBUG.md                # Debugging guide
```

## 🛠️ Technical Stack

- **Frontend**: 
  - Vanilla TypeScript (ES2020 modules)
  - HTML5 Canvas API
  - Modern CSS3 with animations and gradients
  - Socket.io Client for WebSocket communication
  
- **Backend**: 
  - Node.js with Express
  - Socket.io for real-time communication
  - TypeScript for type safety
  
- **Build Tools**: 
  - TypeScript Compiler
  - Separate builds for client (ES modules) and server (CommonJS)

## 🎨 UI Features

- **Modern Design**: Gradient backgrounds, smooth animations, and polished interface
- **Interactive Animations**: Ripple effects, hover transitions, and smooth transforms
- **Visual Feedback**: Pulsing connection indicators, animated user avatars
- **Responsive Layout**: Adapts to different screen sizes
- **Accessibility**: Focus indicators and keyboard navigation support

## ⚠️ Known Limitations

1. **Eraser Tool**: The eraser tool works locally but doesn't sync perfectly with remote users. For full synchronization, erasing would need to be implemented as negative strokes in the stroke history.

2. **Undo/Redo Scope**: Currently, undo/redo works globally but is based on stroke IDs. More advanced conflict resolution could be added for simultaneous operations.

3. **Room System**: Currently uses a single "default" room. Multiple rooms can be implemented by extending the room management system.

4. **Canvas Persistence**: Drawings are stored in memory and lost when the server restarts. For persistence, you would need to add database storage (MongoDB, PostgreSQL, etc.).

5. **Performance**: With many users (100+), the real-time drawing might experience latency. Optimizations like stroke batching, compression, and rate limiting could be added.

6. **Network Issues**: Basic error handling is implemented, but no automatic reconnection. If the connection drops, users need to refresh the page.

7. **Mobile Optimization**: Touch events are supported, but the UI is optimized for desktop. Mobile-specific optimizations could be added.

## 🌐 Browser Compatibility

- ✅ **Chrome** (recommended) - Full support
- ✅ **Firefox** - Full support
- ✅ **Safari** - Full support
- ✅ **Edge** - Full support

Mobile browsers are supported for basic drawing, but the experience is optimized for desktop screens.

## 🐛 Troubleshooting

### Port Already in Use

If you get `EADDRINUSE` error:
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Or use a different port
set PORT=3001
npm start
```

### Canvas Not Drawing

1. Check browser console for errors (F12)
2. Verify WebSocket connection (check status bar)
3. Try refreshing the page
4. Check that canvas elements are loaded

See `DEBUG.md` for detailed troubleshooting guide.

## 📊 Performance Considerations

- **Stroke Storage**: All strokes are stored in memory on the server
- **Real-time Sync**: Uses optimistic rendering for low latency
- **Canvas Redraw**: Full canvas redraw on undo/redo (acceptable for moderate stroke counts)
- **Network**: Each draw-move event is sent individually (could be batched for optimization)

## 🔮 Future Enhancements

- [ ] Multiple rooms/canvases
- [ ] Drawing persistence (database storage)
- [ ] Image export (PNG, JPEG)
- [ ] Shape tools (rectangle, circle, line, etc.)
- [ ] Text tool with custom fonts
- [ ] Layers support
- [ ] Drawing history playback
- [ ] Performance optimizations (batching, compression)
- [ ] Automatic reconnection
- [ ] User authentication
- [ ] Room access control
- [ ] Drawing templates
- [ ] Collaborative cursors with names
- [ ] Chat functionality
- [ ] Export/import drawings

## 📝 Development Notes

- The project uses TypeScript for type safety
- Client code compiles to ES modules for browser compatibility
- Server code compiles to CommonJS for Node.js
- Socket.io is loaded globally from the server
- Canvas operations use efficient path optimization
- Real-time sync uses optimistic rendering

## 🕐 Time Spent

Approximately 15-20 hours including:
- Architecture design and planning
- Implementation of core features
- UI/UX design and styling
- Real-time synchronization
- Testing and debugging
- Documentation

## 📄 License

MIT

## 👤 Author

Created as a coding assignment demonstration showcasing:
- Real-time WebSocket communication
- Canvas API mastery
- Modern UI/UX design
- TypeScript development
- Collaborative application architecture

---

**Enjoy drawing together! 🎨✨**
