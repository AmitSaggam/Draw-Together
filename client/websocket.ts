// Socket.io is loaded globally from /socket.io/socket.io.js
import { CanvasManager } from './canvas.js';
import { Stroke } from './canvas.js';

// handles websocket communication with the server
export class WebSocketManager {
  private socket: any | null = null;
  private canvasManager: CanvasManager;
  private roomId: string = 'default';
  private userName: string = 'User';
  private currentUserId: string = '';
  private isConnected: boolean = false;
  
  // track last point for each remote user (for real-time drawing)
  private lastPoint: Map<string, { x: number; y: number }> = new Map();
  private remoteUsers: Map<string, { color: string; lineWidth: number }> = new Map();

  constructor(canvasManager: CanvasManager) {
    this.canvasManager = canvasManager;
    this.setupCanvasCallbacks();
  }

  private setupCanvasCallbacks(): void {
    // when cursor moves, send position to server
    this.canvasManager.onCursorMove = (x: number, y: number) => {
      if (this.socket && this.isConnected) {
        this.socket.emit('cursor-move', {
          roomId: this.roomId,
          x: x,
          y: y
        });
      }
    };
  }

  connect(serverUrl: string = ''): void {
    if (!serverUrl) {
      serverUrl = window.location.origin;
    }

    // connect to socket.io server
    this.socket = io(serverUrl, {
      transports: ['websocket', 'polling'] // try websocket first, fallback to polling
    });

    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.isConnected = true;
      this.updateStatus('Connected', true);
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
      this.isConnected = false;
      this.updateStatus('Disconnected', false);
    });

    this.socket.on('connect_error', (error: Error) => {
      console.error('Connection error:', error);
      this.updateStatus('Connection Error', false);
    });

    // when joining a room, receive current state
    this.socket.on('room-state', (data: {
      users: Array<{ id: string; name: string; color: string }>;
      canvasHistory: Stroke[];
      currentCanvasState: any;
    }) => {
      console.log('Received room state', data);
      // load existing strokes
      this.canvasManager.loadStrokes(data.canvasHistory);
      // update user list
      this.updateUsersList(data.users);
    });

    // someone else joined the room
    this.socket.on('user-joined', (data: {
      userId: string;
      userName: string;
      color: string;
    }) => {
      console.log('User joined:', data);
      this.addUserToList(data);
    });

    // someone left the room
    this.socket.on('user-left', (data: { userId: string; userName: string }) => {
      console.log('User left:', data);
      this.canvasManager.removeCursor(data.userId);
      this.lastPoint.delete(data.userId);
      this.remoteUsers.delete(data.userId);
      this.removeUserFromList(data.userId);
    });

    // remote user started drawing
    this.socket.on('draw-start', (data: {
      userId: string;
      userName: string;
      color: string;
      x: number;
      y: number;
      lineWidth: number;
      tool: string;
    }) => {
      // store starting point and user info
      this.lastPoint.set(data.userId, { x: data.x, y: data.y });
      this.remoteUsers.set(data.userId, { color: data.color, lineWidth: data.lineWidth });
    });

    // remote user is drawing (real-time updates)
    this.socket.on('draw-move', (data: {
      userId: string;
      color: string;
      x: number;
      y: number;
      prevX: number;
      prevY: number;
    }) => {
      const lastPoint = this.lastPoint.get(data.userId);
      const userInfo = this.remoteUsers.get(data.userId);
      
      if (lastPoint) {
        // draw line segment in real-time
        this.canvasManager.drawRemoteStrokeRealTime(
          data.userId,
          data.color,
          data.x,
          data.y,
          lastPoint.x,
          lastPoint.y,
          userInfo?.lineWidth || 5
        );
        // update last point
        this.lastPoint.set(data.userId, { x: data.x, y: data.y });
      }
    });

    // remote user finished drawing
    this.socket.on('draw-end', (data: {
      stroke: Stroke;
      userId: string;
    }) => {
      // clear tracking for this user's drawing
      this.lastPoint.delete(data.userId);
      // store the complete stroke (already drawn in real-time, but need to store for undo/redo)
      this.canvasManager.drawRemoteStroke(data.stroke, data.userId);
    });

    // cursor movement from other users
    this.socket.on('cursor-move', (data: {
      userId: string;
      userName: string;
      color: string;
      x: number;
      y: number;
    }) => {
      this.canvasManager.updateCursor(data.userId, data.x, data.y, data.color, data.userName);
    });

    // undo action
    this.socket.on('undo', (data: {
      strokeId: string;
      userId: string;
      userName: string;
    }) => {
      this.canvasManager.removeStroke(data.strokeId);
    });

    // redo action
    this.socket.on('redo', (data: {
      strokeId: string;
      userId: string;
      userName: string;
    }) => {
      this.canvasManager.restoreStroke(data.strokeId);
    });

    // canvas cleared
    this.socket.on('clear-canvas', (data: {
      userId: string;
      userName: string;
    }) => {
      this.canvasManager.clearCanvas();
    });

    // eraser (not fully implemented but here for future use)
    this.socket.on('erase', (data: {
      userId: string;
      x: number;
      y: number;
      radius: number;
    }) => {
      // eraser is handled locally for now
      // could implement remote erasing by redrawing canvas without erased strokes
    });
  }

  joinRoom(roomId: string, userName: string): void {
    if (!this.socket || !this.isConnected) {
      console.error('Socket not connected');
      return;
    }

    this.roomId = roomId;
    this.userName = userName;
    this.socket.emit('join-room', roomId, userName);
  }

  sendDrawStart(x: number, y: number, color: string, lineWidth: number, tool: string): void {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit('draw-start', {
      roomId: this.roomId,
      x,
      y,
      color,
      lineWidth,
      tool
    });
  }

  sendDrawMove(x: number, y: number, prevX: number, prevY: number): void {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit('draw-move', {
      roomId: this.roomId,
      x,
      y,
      prevX,
      prevY
    });
  }

  sendDrawEnd(strokeId: string, points: Array<{ x: number; y: number }>, tool: string, lineWidth: number, color: string): void {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit('draw-end', {
      roomId: this.roomId,
      strokeId,
      points,
      tool,
      lineWidth,
      color
    });
  }

  sendUndo(strokeId: string): void {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit('undo', {
      roomId: this.roomId,
      strokeId
    });
  }

  sendRedo(strokeId: string): void {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit('redo', {
      roomId: this.roomId,
      strokeId
    });
  }

  sendClearCanvas(): void {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit('clear-canvas', {
      roomId: this.roomId
    });
  }

  sendErase(x: number, y: number, radius: number): void {
    if (!this.socket || !this.isConnected) return;

    this.socket.emit('erase', {
      roomId: this.roomId,
      x,
      y,
      radius
    });
  }

  private updateStatus(message: string, connected: boolean): void {
    const statusEl = document.getElementById('status');
    if (statusEl) {
      statusEl.textContent = message;
      statusEl.className = connected ? 'status connected' : 'status disconnected';
    }
  }

  // user list management
  private usersList: Map<string, { id: string; name: string; color: string }> = new Map();
  
  private updateUsersList(users: Array<{ id: string; name: string; color: string }>): void {
    const usersListEl = document.getElementById('usersList');
    if (!usersListEl) return;

    // update our internal list
    for (const user of users) {
      this.usersList.set(user.id, user);
    }

    // re-render the list
    usersListEl.innerHTML = '';
    for (const user of this.usersList.values()) {
      const li = document.createElement('li');
      li.innerHTML = `
        <span style="width: 14px; height: 14px; border-radius: 50%; background-color: ${user.color}; display: inline-block; margin-right: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.2);"></span>
        <span>${user.name}</span>
      `;
      usersListEl.appendChild(li);
    }
  }
  
  private addUserToList(user: { id: string; name: string; color: string } | { userId: string; userName: string; color: string }): void {
    // normalize user data (sometimes it comes with userId/userName, sometimes id/name)
    const normalizedUser = 'id' in user 
      ? user 
      : { id: user.userId, name: user.userName, color: user.color };
    
    this.usersList.set(normalizedUser.id, normalizedUser);
    const usersListEl = document.getElementById('usersList');
    if (!usersListEl) return;
    
    const li = document.createElement('li');
    li.innerHTML = `
      <span style="width: 14px; height: 14px; border-radius: 50%; background-color: ${normalizedUser.color}; display: inline-block; margin-right: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.2);"></span>
      <span>${normalizedUser.name}</span>
    `;
    usersListEl.appendChild(li);
  }
  
  private removeUserFromList(userId: string): void {
    this.usersList.delete(userId);
    const usersListEl = document.getElementById('usersList');
    if (!usersListEl) return;
    
    // re-render list
    usersListEl.innerHTML = '';
    for (const user of this.usersList.values()) {
      const li = document.createElement('li');
      li.innerHTML = `
        <span style="width: 14px; height: 14px; border-radius: 50%; background-color: ${user.color}; display: inline-block; margin-right: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.2);"></span>
        <span>${user.name}</span>
      `;
      usersListEl.appendChild(li);
    }
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  getRoomId(): string {
    return this.roomId;
  }

  getUserName(): string {
    return this.userName;
  }
}
