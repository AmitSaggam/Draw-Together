import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { RoomManager } from './rooms';
import path from 'path';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const roomManager = new RoomManager();

// Serve static files from client directory (HTML, CSS)
// __dirname will be dist/server, so we need to go up two levels to reach client
app.use(express.static(path.join(__dirname, '../../client')));

// Serve compiled JavaScript files from dist/client
app.use('/client', express.static(path.join(__dirname, '../client')));

// Serve index.html for root route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../../client/index.html'));
});

const PORT = process.env.PORT || 3000;

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // User joins a room
  socket.on('join-room', (roomId: string, userName: string) => {
    const user = roomManager.addUser(socket.id, roomId, userName);
    socket.join(roomId);
    
    // Send current room state to the new user
    const room = roomManager.getRoom(roomId);
    if (room) {
      // Get all users including the new user
      const allUsers = room.getUsers();
      
      socket.emit('room-state', {
        users: allUsers,
        canvasHistory: room.getCanvasHistory(),
        currentCanvasState: room.getCurrentCanvasState(),
        currentUserId: user.id // Send current user ID so client knows which user they are
      });

      // Notify others in the room about the new user
      socket.to(roomId).emit('user-joined', {
        userId: user.id,
        userName: user.name,
        color: user.color
      });
    }
  });

  // Handle drawing events
  socket.on('draw-start', (data: { roomId: string; x: number; y: number; color: string; lineWidth: number; tool: string }) => {
    const user = roomManager.getUser(socket.id);
    if (user) {
      socket.to(data.roomId).emit('draw-start', {
        userId: user.id,
        userName: user.name,
        ...data,
        color: user.color // Override with user's assigned color
      });
    }
  });

  socket.on('draw-move', (data: { roomId: string; x: number; y: number; prevX: number; prevY: number }) => {
    const user = roomManager.getUser(socket.id);
    if (user) {
      socket.to(data.roomId).emit('draw-move', {
        userId: user.id,
        color: user.color,
        ...data
      });
    }
  });

  socket.on('draw-end', (data: { roomId: string; strokeId: string; points: Array<{x: number; y: number}>; tool?: string; lineWidth?: number; color?: string }) => {
    const user = roomManager.getUser(socket.id);
    const room = roomManager.getRoom(data.roomId);
    
    if (user && room) {
      // Add stroke to room history
      const stroke = room.addStroke({
        id: data.strokeId,
        userId: user.id,
        userName: user.name,
        color: data.color || user.color,
        points: data.points,
        tool: data.tool || 'brush',
        lineWidth: data.lineWidth || 5,
        timestamp: Date.now()
      });

      // Broadcast to all users in room (including sender for consistency)
      io.to(data.roomId).emit('draw-end', {
        stroke: stroke,
        userId: user.id
      });
    }
  });

  // Handle cursor movement for user indicators
  socket.on('cursor-move', (data: { roomId: string; x: number; y: number }) => {
    const user = roomManager.getUser(socket.id);
    if (user) {
      socket.to(data.roomId).emit('cursor-move', {
        userId: user.id,
        userName: user.name,
        color: user.color,
        x: data.x,
        y: data.y
      });
    }
  });

  // Handle undo/redo
  socket.on('undo', (data: { roomId: string; strokeId: string }) => {
    const user = roomManager.getUser(socket.id);
    const room = roomManager.getRoom(data.roomId);
    
    if (user && room) {
      const removed = room.undoStroke(data.strokeId);
      if (removed) {
        // Broadcast to all users including sender
        io.to(data.roomId).emit('undo', {
          strokeId: data.strokeId,
          userId: user.id,
          userName: user.name
        });
      }
    }
  });

  socket.on('redo', (data: { roomId: string; strokeId: string }) => {
    const user = roomManager.getUser(socket.id);
    const room = roomManager.getRoom(data.roomId);
    
    if (user && room) {
      const restored = room.redoStroke(data.strokeId);
      if (restored) {
        // Broadcast to all users including sender
        io.to(data.roomId).emit('redo', {
          strokeId: data.strokeId,
          userId: user.id,
          userName: user.name
        });
      }
    }
  });

  // Handle clear canvas
  socket.on('clear-canvas', (data: { roomId: string }) => {
    const user = roomManager.getUser(socket.id);
    const room = roomManager.getRoom(data.roomId);
    
    if (user && room) {
      room.clearCanvas();
      // Broadcast to all users including sender
      io.to(data.roomId).emit('clear-canvas', {
        userId: user.id,
        userName: user.name
      });
    }
  });

  // Handle eraser
  socket.on('erase', (data: { roomId: string; x: number; y: number; radius: number }) => {
    const user = roomManager.getUser(socket.id);
    if (user) {
      socket.to(data.roomId).emit('erase', {
        userId: user.id,
        ...data
      });
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    const user = roomManager.getUser(socket.id);
    if (user) {
      const room = roomManager.getRoom(user.roomId);
      if (room) {
        socket.to(user.roomId).emit('user-left', {
          userId: user.id,
          userName: user.name
        });
      }
      roomManager.removeUser(socket.id);
    }
    console.log(`User disconnected: ${socket.id}`);
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

