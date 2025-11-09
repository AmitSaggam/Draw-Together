import { CanvasManager } from './canvas.js';
import { WebSocketManager } from './websocket.js';

// Main app class - handles UI and coordinates between canvas and websocket
class CollaborativeCanvasApp {
  private canvasManager!: CanvasManager;
  private wsManager!: WebSocketManager;
  
  // current drawing settings
  private currentTool: string = 'brush';
  private currentColor: string = '#000000';
  private currentLineWidth: number = 5;
  
  // these aren't really used much but keeping for potential future features
  private isDrawing: boolean = false;
  private currentStrokeId: string = '';
  private lastPoint: { x: number; y: number } | null = null;
  private strokeHistory: Array<{ id: string; points: Array<{ x: number; y: number }> }> = [];
  
  // undo/redo tracking
  private undoStack: string[] = [];
  private redoStack: string[] = [];

  constructor() {
    try {
      // set up the canvas first
      this.canvasManager = new CanvasManager('drawingCanvas', 'cursorCanvas');
      
      // then websocket stuff
      this.wsManager = new WebSocketManager(this.canvasManager);
      this.wsManager.connect();
      
      // hook up all the UI elements
      this.setupUI();
      
      // connect canvas events to websocket
      this.setupDrawingHandlers();
    } catch (error) {
      console.error('Failed to initialize app:', error);
    }
  }

  private setupUI(): void {
    // join room button
    const joinBtn = document.getElementById('joinBtn');
    if (joinBtn) {
      joinBtn.addEventListener('click', () => {
        const userNameInput = document.getElementById('userName') as HTMLInputElement;
        const userName = userNameInput?.value.trim() || 'User';
        const roomId = 'default'; // todo: make this configurable later
        this.wsManager.joinRoom(roomId, userName);
        const roomIdEl = document.getElementById('roomId');
        if (roomIdEl) {
          roomIdEl.textContent = `Room: ${roomId}`;
        }
      });
    }

    // tool selection buttons
    const brushBtn = document.getElementById('brushBtn');
    const eraserBtn = document.getElementById('eraserBtn');
    
    if (brushBtn) {
      brushBtn.addEventListener('click', () => {
        this.setTool('brush');
        brushBtn.classList.add('active');
        if (eraserBtn) eraserBtn.classList.remove('active');
      });
    }

    if (eraserBtn) {
      eraserBtn.addEventListener('click', () => {
        this.setTool('eraser');
        eraserBtn.classList.add('active');
        if (brushBtn) brushBtn.classList.remove('active');
      });
    }

    // color picker
    const colorPicker = document.getElementById('colorPicker') as HTMLInputElement;
    if (colorPicker) {
      colorPicker.addEventListener('change', (e) => {
        const target = e.target as HTMLInputElement;
        if (target.value) {
          this.setColor(target.value);
        }
      });
      
      // also update on input for real-time preview (though we don't really use this)
      colorPicker.addEventListener('input', (e) => {
        const target = e.target as HTMLInputElement;
        if (target.value) {
          this.setColor(target.value);
        }
      });
    }

    // brush size slider
    const lineWidth = document.getElementById('lineWidth') as HTMLInputElement;
    const lineWidthValue = document.getElementById('lineWidthValue');
    if (lineWidth) {
      lineWidth.addEventListener('input', (e) => {
        const target = e.target as HTMLInputElement;
        const width = parseInt(target.value) || 5;
        this.setLineWidth(width);
        if (lineWidthValue) {
          lineWidthValue.textContent = width.toString();
        }
      });
    }

    // undo button
    const undoBtn = document.getElementById('undoBtn');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        this.undo();
      });
    }

    // redo button  
    const redoBtn = document.getElementById('redoBtn');
    if (redoBtn) {
      redoBtn.addEventListener('click', () => {
        this.redo();
      });
    }

    // clear canvas button
    const clearBtn = document.getElementById('clearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (confirm('Clear the entire canvas? This can\'t be undone.')) {
          this.clearCanvas();
        }
      });
    }

    // auto-join when page loads
    window.addEventListener('load', () => {
      // small delay to let everything initialize
      setTimeout(() => {
        const userNameInput = document.getElementById('userName') as HTMLInputElement;
        const userName = userNameInput?.value.trim() || 'User';
        this.wsManager.joinRoom('default', userName);
      }, 200);
    });
  }

  // connect canvas drawing events to websocket events
  private setupDrawingHandlers(): void {
    this.canvasManager.onDrawStart = (point, color, lineWidth, tool) => {
      this.wsManager.sendDrawStart(point.x, point.y, color, lineWidth, tool);
    };
    
    this.canvasManager.onDrawMove = (point, prevPoint) => {
      this.wsManager.sendDrawMove(point.x, point.y, prevPoint.x, prevPoint.y);
    };
    
    this.canvasManager.onDrawEnd = (strokeId, points) => {
      // send the completed stroke to server
      this.wsManager.sendDrawEnd(strokeId, points, this.currentTool, this.currentLineWidth, this.currentColor);
      
      // track for undo
      this.undoStack.push(strokeId);
      this.redoStack = []; // clear redo when new action happens
    };
  }

  private setTool(tool: string): void {
    this.currentTool = tool;
    this.canvasManager.setTool(tool);
  }

  private setColor(color: string): void {
    this.currentColor = color;
    this.canvasManager.setColor(color);
  }

  private setLineWidth(width: number): void {
    this.currentLineWidth = width;
    this.canvasManager.setLineWidth(width);
  }

  // undo last action
  private undo(): void {
    if (this.undoStack.length === 0) {
      return; // nothing to undo
    }

    const strokeId = this.undoStack.pop();
    if (strokeId) {
      this.redoStack.push(strokeId);
      this.wsManager.sendUndo(strokeId);
    }
  }

  // redo last undone action
  private redo(): void {
    if (this.redoStack.length === 0) {
      return; // nothing to redo
    }

    const strokeId = this.redoStack.pop();
    if (strokeId) {
      this.undoStack.push(strokeId);
      this.wsManager.sendRedo(strokeId);
    }
  }

  private clearCanvas(): void {
    this.canvasManager.clearCanvas();
    this.wsManager.sendClearCanvas();
    // reset undo/redo stacks
    this.undoStack = [];
    this.redoStack = [];
  }

  // generate unique ID for strokes
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// initialize the app when page is ready
function initApp() {
  try {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        // give it a moment for CSS to apply
        setTimeout(() => {
          new CollaborativeCanvasApp();
        }, 100);
      });
    } else {
      // dom already loaded
      setTimeout(() => {
        new CollaborativeCanvasApp();
      }, 100);
    }
  } catch (error) {
    console.error('Error starting app:', error);
    // could show user-friendly error message here
  }
}

// start the app
initApp();
