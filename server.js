const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = 4523;

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Route for main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Store connected users
const users = {};

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Handle user joining
  socket.on('join', (username) => {
    if (!username || username.trim() === '') {
      username = `Guest${Math.floor(Math.random() * 1000)}`;
    }
    
    users[socket.id] = {
      id: socket.id,
      username: username.trim(),
      color: getRandomColor()
    };

    // Send welcome message to the user
    socket.emit('message', {
      type: 'system',
      text: `Welcome to Cozy Chat, ${username}! ☕`,
      timestamp: new Date().toISOString()
    });

    // Broadcast to everyone else
    socket.broadcast.emit('message', {
      type: 'system',
      text: `${username} joined the chat`,
      timestamp: new Date().toISOString()
    });

    // Send updated user list
    io.emit('users', Object.values(users));
  });

  // Handle chat messages
  socket.on('chat message', (msg) => {
    const user = users[socket.id];
    if (user && msg.trim()) {
      io.emit('message', {
        type: 'chat',
        user: user,
        text: msg.trim(),
        timestamp: new Date().toISOString()
      });
    }
  });

  // Handle typing
  socket.on('typing', (isTyping) => {
    const user = users[socket.id];
    if (user) {
      socket.broadcast.emit('user typing', {
        username: user.username,
        isTyping: isTyping
      });
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    const user = users[socket.id];
    if (user) {
      console.log(`User disconnected: ${user.username}`);
      io.emit('message', {
        type: 'system',
        text: `${user.username} left the chat`,
        timestamp: new Date().toISOString()
      });
      delete users[socket.id];
      io.emit('users', Object.values(users));
    }
  });
});

// Generate random warm color for user
function getRandomColor() {
  const warmColors = [
    '#c17f59', '#b5651d', '#cd853f', '#d2691e', '#a0522d',
    '#bc8f8f', '#f4a460', '#daa520', '#b8860b', '#8b7355',
    '#8b4513', '#a67b5b', '#9c8061', '#8b8378', '#c4a484'
  ];
  return warmColors[Math.floor(Math.random() * warmColors.length)];
}

// Start server
server.listen(PORT, () => {
  console.log(`☕ Cozy Chat is brewing on http://localhost:${PORT}`);
});
