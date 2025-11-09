# Architecture Documentation

## Overview

The Collaborative Canvas application is built with a client-server architecture using WebSockets for real-time communication. The frontend uses vanilla TypeScript with HTML5 Canvas for drawing, and the backend uses Node.js with Express and Socket.io.

## System Architecture

```
┌─────────────┐         WebSocket          ┌─────────────┐
│   Client 1  │◄──────────────────────────►│             │
│  (Browser)  │                             │   Server    │
└─────────────┘                             │  (Node.js)  │
                                            │             │
┌─────────────┐         WebSocket          │             │
│   Client 2  │◄──────────────────────────►│             │
│  (Browser)  │                             │             │
└─────────────┘                             └─────────────┘
```

## Data Flow

### Drawing Event Flow

```
User Action (Mouse/Touch)
    ↓
CanvasManager (client/canvas.ts)
    ├─ Draws on local canvas
    └─ Triggers callback (onDrawStart/onDrawMove/onDrawEnd)
        ↓
WebSocketManager (client/websocket.ts)
    ├─ Serializes drawing data
    └─ Sends to server via Socket.io
        ↓
Server (server/server.ts)
    ├─ Receives drawing event
    ├─ Stores stroke in Room (server/rooms.ts)
    └─ Broadcasts to all clients in room
        ↓
Other Clients
    ├─ Receive drawing event
    ├─ CanvasManager draws on their canvas
    └─ User sees real-time drawing
```

### Real-time Drawing Strategy

1. **Draw-Start Event**: When user starts drawing
   - Client draws locally immediately
   - Sends `draw-start` event with starting coordinates, color, line width, tool
   - Server broadcasts to other clients
   - Other clients prepare to receive drawing data

2. **Draw-Move Events**: During drawing
   - Client draws line segments locally as mouse moves
   - Sends `draw-move` events with current and previous coordinates
   - Server broadcasts to other clients
   - Other clients draw line segments in real-time (optimistic rendering)

3. **Draw-End Event**: When user finishes drawing
   - Client completes local drawing
   - Sends `draw-end` event with complete stroke data (all points)
   - Server stores stroke in room history
   - Server broadcasts to all clients (including sender for consistency)
   - All clients store stroke for undo/redo

## WebSocket Protocol

### Client → Server Events

#### `join-room`
```typescript
{
  roomId: string,
  userName: string
}
```
User joins a room. Server responds with `room-state`.

#### `draw-start`
```typescript
{
  roomId: string,
  x: number,
  y: number,
  color: string,
  lineWidth: number,
  tool: string
}
```
User starts drawing. Server broadcasts to other users in room.

#### `draw-move`
```typescript
{
  roomId: string,
  x: number,
  y: number,
  prevX: number,
  prevY: number
}
```
User continues drawing. Server broadcasts to other users for real-time rendering.

#### `draw-end`
```typescript
{
  roomId: string,
  strokeId: string,
  points: Array<{x: number, y: number}>,
  tool: string,
  lineWidth: number,
  color: string
}
```
User finishes drawing. Server stores stroke and broadcasts to all users.

#### `cursor-move`
```typescript
{
  roomId: string,
  x: number,
  y: number
}
```
User moves cursor. Server broadcasts to show cursor indicator to other users.

#### `undo`
```typescript
{
  roomId: string,
  strokeId: string
}
```
User undoes a stroke. Server removes from history and broadcasts.

#### `redo`
```typescript
{
  roomId: string,
  strokeId: string
}
```
User redoes a stroke. Server restores to history and broadcasts.

#### `clear-canvas`
```typescript
{
  roomId: string
}
```
User clears the canvas. Server clears history and broadcasts.

### Server → Client Events

#### `room-state`
Sent when user joins a room.
```typescript
{
  users: Array<{id: string, name: string, color: string}>,
  canvasHistory: Array<Stroke>,
  currentCanvasState: ImageData | null
}
```

#### `user-joined`
Broadcasted when a new user joins.
```typescript
{
  userId: string,
  userName: string,
  color: string
}
```

#### `user-left`
Broadcasted when a user leaves.
```typescript
{
  userId: string,
  userName: string
}
```

#### `draw-start`, `draw-move`, `draw-end`
Same structure as client events, but includes `userId`, `userName`, and `color`.

#### `cursor-move`
```typescript
{
  userId: string,
  userName: string,
  color: string,
  x: number,
  y: number
}
```

#### `undo`, `redo`
```typescript
{
  strokeId: string,
  userId: string,
  userName: string
}
```

#### `clear-canvas`
```typescript
{
  userId: string,
  userName: string
}
```

## Undo/Redo Strategy

### Current Implementation

1. **Stroke Storage**: Each stroke is stored in the room's `canvasHistory` array with a unique ID.

2. **Undo Stack**: When a stroke is created, it's added to the history. When undone, it's moved to an `undoneStrokes` array.

3. **Redo Stack**: The `undoneStrokes` array acts as the redo stack. When a stroke is redone, it's moved back to `canvasHistory`.

4. **Global Operations**: When any user undoes/redoes, the server updates the room state and broadcasts to all clients. All clients update their local canvas state.

5. **Conflict Resolution**: 
   - If User A undoes User B's stroke, it's removed from all users' canvases
   - The undo operation is applied based on stroke ID, not user ownership
   - Currently, users can undo any stroke (not just their own)

### Limitations

- No operation ordering: If two users undo simultaneously, there's no guarantee of order
- No conflict detection: Simultaneous undos of the same stroke aren't handled specially
- Simple approach: Uses a single undo/redo stack per room, not per user

### Improved Strategy (Future)

1. **Operation Log**: Maintain a chronological log of all operations (draw, undo, redo)
2. **Vector Clocks**: Use vector clocks to order operations from different users
3. **Operational Transform**: Apply operational transform for conflict-free undo/redo
4. **User-specific Undo**: Allow users to undo only their own strokes, or implement a permission system

## Canvas Operations

### Drawing Implementation

1. **Path Optimization**: 
   - Stores all points in a stroke
   - Draws line segments between consecutive points
   - Uses Canvas `lineTo()` for smooth curves

2. **Layer Management**:
   - Main canvas: Stores all strokes
   - Cursor canvas: Overlay for cursor indicators (separate canvas for performance)
   - Redraws entire canvas on undo/redo (simple but works)

3. **Efficient Redrawing**:
   - Stores all strokes in memory
   - On undo/redo, clears canvas and redraws all active strokes
   - Could be optimized with canvas layers or dirty regions

### Performance Decisions

1. **Real-time Rendering**: Draws line segments immediately on `draw-move` events for low latency
2. **Stroke Storage**: Stores complete stroke data for accurate undo/redo
3. **Canvas Redraw**: Redraws entire canvas on undo/redo (acceptable for moderate stroke counts)
4. **No Batching**: Sends each `draw-move` event individually (could batch for high-frequency events)

### Optimizations (Future)

1. **Stroke Batching**: Batch multiple draw-move events into a single message
2. **Dirty Regions**: Only redraw changed areas of canvas
3. **Canvas Layers**: Use separate layers for different stroke types
4. **Compression**: Compress stroke data for network transmission
5. **Delta Encoding**: Send only changes, not full stroke data

## Conflict Resolution

### Simultaneous Drawing

**Current Approach**: Last-write-wins
- When multiple users draw simultaneously, all strokes are stored
- Strokes are drawn in the order they're received
- No explicit conflict resolution - canvas state is the union of all strokes

**Handling**:
- Each stroke has a unique ID and timestamp
- Strokes are stored in order of completion (`draw-end` events)
- Canvas redraws all strokes in storage order

### Overlapping Areas

**Current Approach**: Strokes are drawn on top of each other
- No special handling for overlapping areas
- Later strokes appear on top of earlier strokes
- Eraser tool uses `destination-out` composite operation

### Network Latency

**Current Approach**: Optimistic rendering
- Local drawing happens immediately (no wait for server)
- Remote drawing happens as events are received
- Final stroke storage ensures consistency

**Issues**:
- If network is slow, real-time drawing appears laggy
- No client-side prediction or interpolation
- No handling of out-of-order events

## Room Management

### Room Structure

```typescript
class Room {
  id: string
  users: Map<socketId, User>
  canvasHistory: Stroke[]
  undoneStrokes: Stroke[]
  currentCanvasState: ImageData | null
}
```

### User Management

- Each user gets a unique ID and color
- Users are tracked by socket ID
- When user disconnects, they're removed from the room
- Empty rooms are cleaned up (optional)

### Room State Synchronization

1. **On Join**: New user receives complete room state (users, canvas history)
2. **On Draw**: Stroke is added to room history and broadcasted
3. **On Undo/Redo**: Room history is updated and broadcasted
4. **On Clear**: Room history is cleared and broadcasted

## Error Handling

### Client-Side

- Connection errors: Shows status message, attempts to reconnect
- Canvas errors: Logs to console, continues operation
- WebSocket errors: Logs to console, maintains local state

### Server-Side

- Invalid events: Logs error, ignores event
- Room not found: Creates room if needed
- User not found: Logs error, ignores event
- Socket errors: Logs error, removes user from room

## Security Considerations

### Current Implementation

- No authentication: Anyone can join any room
- No authorization: Anyone can draw, undo, clear
- No input validation: Assumes valid data from clients
- No rate limiting: No protection against spam

### Improvements Needed

1. **Authentication**: Add user authentication
2. **Authorization**: Implement permissions (who can draw, undo, clear)
3. **Input Validation**: Validate all incoming data
4. **Rate Limiting**: Limit events per user per second
5. **Room Access Control**: Restrict room access
6. **Data Sanitization**: Sanitize user names and data

## Scalability

### Current Limitations

- Single server: All users connected to one server
- In-memory storage: Room state stored in memory
- No load balancing: Can't scale horizontally
- No database: No persistence

### Scaling Strategies

1. **Horizontal Scaling**: 
   - Use Redis for shared state
   - Use Socket.io with Redis adapter for multi-server support
   - Load balance WebSocket connections

2. **Database Storage**:
   - Store strokes in database (MongoDB, PostgreSQL)
   - Implement pagination for large canvases
   - Use database for room state

3. **Caching**:
   - Cache frequently accessed room states
   - Use CDN for static assets
   - Cache user sessions

4. **Optimization**:
   - Batch stroke events
   - Compress stroke data
   - Use binary protocols (MessagePack)
   - Implement stroke compression algorithms

## Testing Strategy

### Unit Tests

- Canvas operations (drawing, erasing, undo/redo)
- Room management (add/remove users, stroke storage)
- WebSocket event handling

### Integration Tests

- Full drawing flow (start → move → end)
- Multi-user scenarios
- Undo/redo across users
- Room state synchronization

### Load Tests

- Multiple concurrent users
- High-frequency drawing events
- Network latency simulation
- Server resource usage

## Deployment

### Requirements

- Node.js server
- WebSocket support
- Static file serving

### Deployment Options

1. **Heroku**: Easy deployment, auto-scaling
2. **AWS**: EC2 for server, S3 for static files
3. **Docker**: Containerize application
4. **Kubernetes**: For scaling and load balancing

### Environment Variables

- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment (development/production)

## Conclusion

This architecture provides a solid foundation for a collaborative drawing application. The real-time synchronization works well for moderate numbers of users, and the code is structured to allow for future enhancements and optimizations.

