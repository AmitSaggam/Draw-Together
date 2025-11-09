// Type definitions for Socket.io client (loaded globally)
declare const io: {
  (url?: string, options?: any): Socket;
};

interface Socket {
  on(event: string, callback: (data?: any) => void): void;
  emit(event: string, data?: any): void;
  disconnect(): void;
  id: string;
}

