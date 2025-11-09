// Canvas drawing logic
export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  id: string;
  userId: string;
  userName: string;
  color: string;
  points: Point[];
  tool: string;
  lineWidth: number;
  timestamp: number;
}

// Manages the canvas drawing - handles mouse/touch events and rendering
export class CanvasManager {
  private drawingCanvas: HTMLCanvasElement;
  private cursorCanvas: HTMLCanvasElement;
  private drawingCtx: CanvasRenderingContext2D;
  private cursorCtx: CanvasRenderingContext2D;
  
  // drawing state
  private isDrawing: boolean = false;
  private currentStroke: Point[] = [];
  private currentStrokeId: string = '';
  
  // tool settings
  private currentTool: string = 'brush';
  private currentColor: string = '#000000';
  private currentLineWidth: number = 5;
  
  // stroke storage for undo/redo
  private strokes: Map<string, Stroke> = new Map();
  private undoneStrokes: Set<string> = new Set();
  
  // other users' cursors
  private otherUsersCursors: Map<string, { x: number; y: number; color: string; userName: string }> = new Map();

  constructor(drawingCanvasId: string, cursorCanvasId: string) {
    // get canvas elements
    this.drawingCanvas = document.getElementById(drawingCanvasId) as HTMLCanvasElement;
    this.cursorCanvas = document.getElementById(cursorCanvasId) as HTMLCanvasElement;

    if (!this.drawingCanvas || !this.cursorCanvas) {
      const errorMsg = `Canvas elements not found: ${drawingCanvasId}, ${cursorCanvasId}`;
      console.error(errorMsg);
      throw new Error(errorMsg);
    }

    // get 2d contexts
    const drawingCtx = this.drawingCanvas.getContext('2d');
    const cursorCtx = this.cursorCanvas.getContext('2d');

    if (!drawingCtx || !cursorCtx) {
      console.error('Could not get canvas contexts');
      throw new Error('Could not get canvas contexts');
    }

    this.drawingCtx = drawingCtx;
    this.cursorCtx = cursorCtx;

    // initialize canvas size and event listeners
    this.setupCanvas();
    this.setupEventListeners();
    
    // debug log (can remove later)
    console.log('CanvasManager initialized', {
      drawingCanvas: {
        width: this.drawingCanvas.width,
        height: this.drawingCanvas.height
      }
    });
  }

  private setupCanvas(): void {
    const resizeCanvas = () => {
      const container = this.drawingCanvas.parentElement;
      if (!container) {
        console.error('Canvas container not found');
        return;
      }

      // wait for next frame so CSS has time to apply
      requestAnimationFrame(() => {
        const width = container.clientWidth || 800;
        const height = container.clientHeight || 600;

        if (width > 0 && height > 0) {
          // set actual canvas dimensions
          this.drawingCanvas.width = width;
          this.drawingCanvas.height = height;
          this.cursorCanvas.width = width;
          this.cursorCanvas.height = height;

          // set CSS size to match
          this.drawingCanvas.style.width = width + 'px';
          this.drawingCanvas.style.height = height + 'px';
          this.cursorCanvas.style.width = width + 'px';
          this.cursorCanvas.style.height = height + 'px';

          // redraw everything after resize
          this.redrawCanvas();
        } else {
          console.warn('Canvas container has zero dimensions');
        }
      });
    };

    // initial resize - handle different loading states
    if (document.readyState === 'complete') {
      resizeCanvas();
    } else {
      window.addEventListener('load', resizeCanvas);
      // also try immediately in case it's already loaded
      setTimeout(resizeCanvas, 100);
    }
    
    // handle window resize
    window.addEventListener('resize', resizeCanvas);

    // set canvas drawing properties
    this.drawingCtx.lineCap = 'round';
    this.drawingCtx.lineJoin = 'round';
    this.cursorCtx.lineCap = 'round';
    this.cursorCtx.lineJoin = 'round';
  }

  private setupEventListeners(): void {
    // mouse events
    this.drawingCanvas.addEventListener('mousedown', this.onMouseDown.bind(this));
    this.drawingCanvas.addEventListener('mousemove', this.onMouseMove.bind(this));
    this.drawingCanvas.addEventListener('mouseup', this.onMouseUp.bind(this));
    this.drawingCanvas.addEventListener('mouseleave', this.onMouseUp.bind(this));

    // touch events for mobile
    this.drawingCanvas.addEventListener('touchstart', this.onTouchStart.bind(this));
    this.drawingCanvas.addEventListener('touchmove', this.onTouchMove.bind(this));
    this.drawingCanvas.addEventListener('touchend', this.onTouchEnd.bind(this));
    this.drawingCanvas.addEventListener('touchcancel', this.onTouchEnd.bind(this));
  }

  // convert screen coordinates to canvas coordinates
  private getCanvasCoordinates(e: MouseEvent | TouchEvent): Point {
    const rect = this.drawingCanvas.getBoundingClientRect();
    
    // handle edge case where canvas has no size
    if (rect.width === 0 || rect.height === 0) {
      console.warn('Canvas rect has zero dimensions');
      return { x: 0, y: 0 };
    }
    
    // calculate scale (canvas internal size vs displayed size)
    const scaleX = this.drawingCanvas.width / rect.width;
    const scaleY = this.drawingCanvas.height / rect.height;

    if (e instanceof MouseEvent) {
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      
      // clamp to canvas bounds
      return {
        x: Math.max(0, Math.min(x, this.drawingCanvas.width)),
        y: Math.max(0, Math.min(y, this.drawingCanvas.height))
      };
    } else {
      // touch event
      const touch = e.touches[0] || e.changedTouches[0];
      const x = (touch.clientX - rect.left) * scaleX;
      const y = (touch.clientY - rect.top) * scaleY;
      
      return {
        x: Math.max(0, Math.min(x, this.drawingCanvas.width)),
        y: Math.max(0, Math.min(y, this.drawingCanvas.height))
      };
    }
  }

  private onMouseDown(e: MouseEvent): void {
    e.preventDefault();
    const point = this.getCanvasCoordinates(e);
    this.startDrawing(point);
  }

  private onMouseMove(e: MouseEvent): void {
    const point = this.getCanvasCoordinates(e);
    if (this.isDrawing) {
      this.continueDrawing(point);
    }
    // always update cursor for other users
    this.onCursorMove(point.x, point.y);
  }

  private onMouseUp(e: MouseEvent): void {
    if (this.isDrawing) {
      this.finishDrawing();
    }
  }

  private onTouchStart(e: TouchEvent): void {
    e.preventDefault();
    const point = this.getCanvasCoordinates(e);
    this.startDrawing(point);
  }

  private onTouchMove(e: TouchEvent): void {
    e.preventDefault();
    const point = this.getCanvasCoordinates(e);
    if (this.isDrawing) {
      this.continueDrawing(point);
    }
    this.onCursorMove(point.x, point.y);
  }

  private onTouchEnd(e: TouchEvent): void {
    e.preventDefault();
    if (this.isDrawing) {
      this.finishDrawing();
    }
  }

  private startDrawing(point: Point): void {
    if (!this.enableDrawing) return;
    
    // make sure canvas is ready
    if (this.drawingCanvas.width === 0 || this.drawingCanvas.height === 0) {
      console.warn('Canvas has zero dimensions, cannot draw');
      this.setupCanvas(); // try to fix it
      return;
    }
    
    this.isDrawing = true;
    this.currentStroke = [point];
    this.currentStrokeId = this.generateId();
    
    // set up brush if that's the tool
    if (this.currentTool === 'brush') {
      this.drawingCtx.strokeStyle = this.currentColor;
      this.drawingCtx.lineWidth = this.currentLineWidth;
      this.drawingCtx.beginPath();
      this.drawingCtx.moveTo(point.x, point.y);
    }
    
    // notify websocket that we started drawing
    this.onDrawStart(point, this.currentColor, this.currentLineWidth, this.currentTool);
  }

  private continueDrawing(point: Point): void {
    if (!this.isDrawing || !this.enableDrawing) return;

    // get previous point for line drawing
    const prevPoint = this.currentStroke.length > 0 
      ? this.currentStroke[this.currentStroke.length - 1] 
      : point;
    
    this.currentStroke.push(point);

    // draw based on tool
    if (this.currentTool === 'brush') {
      this.drawingCtx.lineTo(point.x, point.y);
      this.drawingCtx.stroke();
    } else if (this.currentTool === 'eraser') {
      // eraser clears area
      this.drawingCtx.save();
      this.drawingCtx.globalCompositeOperation = 'destination-out';
      this.drawingCtx.beginPath();
      this.drawingCtx.arc(point.x, point.y, this.currentLineWidth / 2, 0, Math.PI * 2);
      this.drawingCtx.fill();
      this.drawingCtx.restore();
    }
    
    // send move event to server
    this.onDrawMove(point, prevPoint);
  }

  private finishDrawing(): void {
    if (!this.isDrawing) return;

    this.isDrawing = false;

    if (this.currentStroke.length > 0) {
      // store the stroke locally
      const stroke: Stroke = {
        id: this.currentStrokeId,
        userId: '', // will be set by server response
        userName: '',
        color: this.currentColor,
        points: [...this.currentStroke],
        tool: this.currentTool,
        lineWidth: this.currentLineWidth,
        timestamp: Date.now()
      };
      
      this.strokes.set(this.currentStrokeId, stroke);
      
      // notify websocket
      this.onDrawEnd(this.currentStrokeId, [...this.currentStroke]);
      
      this.currentStroke = [];
    }
  }
  
  // draw stroke from another user in real-time (optimistic rendering)
  drawRemoteStrokeRealTime(userId: string, color: string, x: number, y: number, prevX: number, prevY: number, lineWidth: number): void {
    this.drawingCtx.strokeStyle = color;
    this.drawingCtx.lineWidth = lineWidth;
    this.drawingCtx.beginPath();
    this.drawingCtx.moveTo(prevX, prevY);
    this.drawingCtx.lineTo(x, y);
    this.drawingCtx.stroke();
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // public methods for tool settings
  setTool(tool: string): void {
    this.currentTool = tool;
    if (tool === 'eraser') {
      this.drawingCanvas.style.cursor = 'grab';
    } else {
      this.drawingCanvas.style.cursor = 'crosshair';
    }
  }

  setColor(color: string): void {
    this.currentColor = color;
  }

  setLineWidth(width: number): void {
    this.currentLineWidth = width;
  }

  // add stroke from remote user (after it's complete)
  drawRemoteStroke(stroke: Stroke, userId: string): void {
    this.strokes.set(stroke.id, stroke);
    this.redrawStroke(stroke);
  }

  // redraw a single stroke
  private redrawStroke(stroke: Stroke): void {
    if (stroke.tool === 'brush') {
      this.drawingCtx.strokeStyle = stroke.color;
      this.drawingCtx.lineWidth = stroke.lineWidth;
      this.drawingCtx.beginPath();

      if (stroke.points.length > 0) {
        this.drawingCtx.moveTo(stroke.points[0].x, stroke.points[0].y);
        for (let i = 1; i < stroke.points.length; i++) {
          this.drawingCtx.lineTo(stroke.points[i].x, stroke.points[i].y);
        }
        this.drawingCtx.stroke();
      }
    }
    // eraser strokes are handled differently - they modify existing strokes
  }

  // redraw entire canvas (useful for undo/redo)
  redrawCanvas(): void {
    // clear canvas
    this.drawingCtx.clearRect(0, 0, this.drawingCanvas.width, this.drawingCanvas.height);

    // redraw all active strokes
    for (const stroke of this.strokes.values()) {
      if (!this.undoneStrokes.has(stroke.id)) {
        this.redrawStroke(stroke);
      }
    }
  }

  // remove stroke (undo)
  removeStroke(strokeId: string): void {
    this.undoneStrokes.add(strokeId);
    this.redrawCanvas();
  }

  // restore stroke (redo)
  restoreStroke(strokeId: string): void {
    this.undoneStrokes.delete(strokeId);
    this.redrawCanvas();
  }

  // clear everything
  clearCanvas(): void {
    this.strokes.clear();
    this.undoneStrokes.clear();
    this.drawingCtx.clearRect(0, 0, this.drawingCanvas.width, this.drawingCanvas.height);
  }

  // load strokes from server (when joining room)
  loadStrokes(strokes: Stroke[]): void {
    this.strokes.clear();
    this.undoneStrokes.clear();
    for (const stroke of strokes) {
      this.strokes.set(stroke.id, stroke);
    }
    this.redrawCanvas();
  }

  // update cursor position for other users
  updateCursor(userId: string, x: number, y: number, color: string, userName: string): void {
    this.otherUsersCursors.set(userId, { x, y, color, userName });
    this.redrawCursors();
  }

  // remove cursor when user leaves
  removeCursor(userId: string): void {
    this.otherUsersCursors.delete(userId);
    this.redrawCursors();
  }

  // redraw all user cursors
  private redrawCursors(): void {
    this.cursorCtx.clearRect(0, 0, this.cursorCanvas.width, this.cursorCanvas.height);
    
    for (const [userId, cursor] of this.otherUsersCursors.entries()) {
      // draw cursor circle
      this.cursorCtx.fillStyle = cursor.color;
      this.cursorCtx.beginPath();
      this.cursorCtx.arc(cursor.x, cursor.y, 8, 0, Math.PI * 2);
      this.cursorCtx.fill();
      
      // white border
      this.cursorCtx.strokeStyle = 'white';
      this.cursorCtx.lineWidth = 2;
      this.cursorCtx.stroke();
      
      // user name label
      this.cursorCtx.fillStyle = cursor.color;
      this.cursorCtx.font = '12px Arial';
      this.cursorCtx.fillText(cursor.userName, cursor.x + 12, cursor.y - 8);
    }
  }

  // callbacks - set by main app
  onCursorMove: (x: number, y: number) => void = () => {};
  onDrawStart: (point: Point, color: string, lineWidth: number, tool: string) => void = () => {};
  onDrawMove: (point: Point, prevPoint: Point) => void = () => {};
  onDrawEnd: (strokeId: string, points: Point[]) => void = () => {};

  // enable/disable drawing
  private enableDrawing: boolean = true;
  
  setDrawingEnabled(enabled: boolean): void {
    this.enableDrawing = enabled;
  }
  
  getDrawingEnabled(): boolean {
    return this.enableDrawing;
  }
  
  getCurrentStrokeId(): string {
    return this.currentStrokeId;
  }
}
