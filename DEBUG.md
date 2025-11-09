# Debugging Guide

## If Canvas is Not Working

### 1. Check Browser Console
Open browser DevTools (F12) and check the Console tab for errors.

### 2. Common Issues

#### Canvas is Blank
- **Issue**: Canvas has zero dimensions
- **Solution**: Check if the canvas container has proper CSS dimensions
- **Check**: Look in console for "Canvas has zero dimensions" warning

#### Drawing Doesn't Appear
- **Issue**: Canvas coordinates are wrong
- **Solution**: Check canvas width/height attributes match CSS size
- **Check**: Look in console for canvas initialization log

#### WebSocket Not Connecting
- **Issue**: Server is not running or connection failed
- **Solution**: Check server is running on port 3000
- **Check**: Look for "Connected to server" message in console

### 3. Debug Steps

1. **Open Browser Console** (F12)
2. **Check for Errors**: Look for red error messages
3. **Check Canvas Dimensions**: 
   ```javascript
   // In browser console
   const canvas = document.getElementById('drawingCanvas');
   console.log('Canvas dimensions:', canvas.width, canvas.height);
   console.log('Canvas CSS size:', canvas.clientWidth, canvas.clientHeight);
   ```
4. **Check WebSocket Connection**:
   ```javascript
   // In browser console
   // Should see socket.io connected
   ```
5. **Test Drawing Manually**:
   ```javascript
   // In browser console
   const canvas = document.getElementById('drawingCanvas');
   const ctx = canvas.getContext('2d');
   ctx.strokeStyle = '#000000';
   ctx.lineWidth = 5;
   ctx.beginPath();
   ctx.moveTo(10, 10);
   ctx.lineTo(100, 100);
   ctx.stroke();
   ```
   If this works, the canvas is fine and the issue is with event handlers.

### 4. Common Fixes

#### Canvas Not Initializing
- Wait for page to fully load
- Check that canvas elements exist in HTML
- Check CSS is loaded

#### Events Not Firing
- Check that canvas is not covered by another element
- Check that canvas has proper z-index
- Check that pointer-events are not disabled

#### WebSocket Issues
- Check server is running: `npm start`
- Check port 3000 is not blocked
- Check firewall settings
- Check browser console for connection errors

### 5. Enable Verbose Logging

Add this to browser console to see all events:
```javascript
// Monitor all canvas events
const canvas = document.getElementById('drawingCanvas');
['mousedown', 'mousemove', 'mouseup', 'touchstart', 'touchmove', 'touchend'].forEach(event => {
  canvas.addEventListener(event, (e) => {
    console.log('Canvas event:', event, e);
  });
});
```

