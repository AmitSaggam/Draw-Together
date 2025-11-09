import { v4 as uuidv4 } from 'uuid';

export interface User {
  id: string;
  socketId: string;
  roomId: string;
  name: string;
  color: string;
}

export interface Stroke {
  id: string;
  userId: string;
  userName: string;
  color: string;
  points: Array<{x: number; y: number}>;
  tool: string;
  lineWidth: number;
  timestamp: number;
}

export class Room {
  private id: string;
  private users: Map<string, User>;
  private canvasHistory: Stroke[];
  private undoneStrokes: Stroke[];
  private currentCanvasState: ImageData | null;

  // Predefined colors for users
  private static readonly USER_COLORS = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
    '#F8B739', '#6C5CE7', '#00B894', '#E17055'
  ];

  constructor(id: string) {
    this.id = id;
    this.users = new Map();
    this.canvasHistory = [];
    this.undoneStrokes = [];
    this.currentCanvasState = null;
  }

  getId(): string {
    return this.id;
  }

  addUser(socketId: string, userName: string): User {
    const userId = uuidv4();
    const colorIndex = this.users.size % Room.USER_COLORS.length;
    const color = Room.USER_COLORS[colorIndex];

    const user: User = {
      id: userId,
      socketId,
      roomId: this.id,
      name: userName,
      color
    };

    this.users.set(socketId, user);
    return user;
  }

  removeUser(socketId: string): boolean {
    return this.users.delete(socketId);
  }

  getUser(socketId: string): User | undefined {
    return this.users.get(socketId);
  }

  getUserById(userId: string): User | undefined {
    for (const user of this.users.values()) {
      if (user.id === userId) {
        return user;
      }
    }
    return undefined;
  }

  getUsers(): User[] {
    return Array.from(this.users.values());
  }

  addStroke(stroke: Stroke): Stroke {
    this.canvasHistory.push(stroke);
    // Clear undone strokes when new stroke is added (can't redo after new action)
    this.undoneStrokes = [];
    return stroke;
  }

  undoStroke(strokeId: string): boolean {
    const index = this.canvasHistory.findIndex(s => s.id === strokeId);
    if (index !== -1) {
      const stroke = this.canvasHistory.splice(index, 1)[0];
      this.undoneStrokes.push(stroke);
      return true;
    }
    return false;
  }

  redoStroke(strokeId: string): boolean {
    const index = this.undoneStrokes.findIndex(s => s.id === strokeId);
    if (index !== -1) {
      const stroke = this.undoneStrokes.splice(index, 1)[0];
      this.canvasHistory.push(stroke);
      return true;
    }
    return false;
  }

  getCanvasHistory(): Stroke[] {
    return this.canvasHistory;
  }

  getCurrentCanvasState(): ImageData | null {
    return this.currentCanvasState;
  }

  setCurrentCanvasState(state: ImageData): void {
    this.currentCanvasState = state;
  }

  clearCanvas(): void {
    this.canvasHistory = [];
    this.undoneStrokes = [];
    this.currentCanvasState = null;
  }
}

export class RoomManager {
  private rooms: Map<string, Room>;
  private users: Map<string, User>; // Map socketId to User

  constructor() {
    this.rooms = new Map();
    this.users = new Map();
  }

  getOrCreateRoom(roomId: string): Room {
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Room(roomId));
    }
    return this.rooms.get(roomId)!;
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  addUser(socketId: string, roomId: string, userName: string): User {
    const room = this.getOrCreateRoom(roomId);
    const user = room.addUser(socketId, userName);
    this.users.set(socketId, user);
    return user;
  }

  removeUser(socketId: string): boolean {
    const user = this.users.get(socketId);
    if (user) {
      const room = this.rooms.get(user.roomId);
      if (room) {
        room.removeUser(socketId);
        // Clean up empty rooms (optional - you might want to keep them)
        if (room.getUsers().length === 0) {
          this.rooms.delete(user.roomId);
        }
      }
      this.users.delete(socketId);
      return true;
    }
    return false;
  }

  getUser(socketId: string): User | undefined {
    return this.users.get(socketId);
  }
}

