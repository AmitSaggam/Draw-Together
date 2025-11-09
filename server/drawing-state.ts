// Drawing state management utilities
// This file can be extended for more complex state management

export interface DrawingEvent {
  type: 'draw' | 'erase' | 'clear';
  userId: string;
  timestamp: number;
  data: any;
}

export class DrawingStateManager {
  private events: DrawingEvent[];
  private currentState: ImageData | null;

  constructor() {
    this.events = [];
    this.currentState = null;
  }

  addEvent(event: DrawingEvent): void {
    this.events.push(event);
  }

  getEvents(): DrawingEvent[] {
    return this.events;
  }

  getEventsSince(timestamp: number): DrawingEvent[] {
    return this.events.filter(e => e.timestamp > timestamp);
  }

  setCurrentState(state: ImageData): void {
    this.currentState = state;
  }

  getCurrentState(): ImageData | null {
    return this.currentState;
  }

  clear(): void {
    this.events = [];
    this.currentState = null;
  }
}

