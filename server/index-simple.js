const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ["http://localhost:3000", "http://localhost:3004"],
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Store active rooms and users (in-memory for demo)
const activeRooms = new Map();
const users = new Map(); // Simple user store for demo

// Simple authentication for demo
const authenticateUser = (username, password) => {
  // For demo: accept any username/password
  const userId = Math.random().toString(36).substr(2, 9);
  return {
    id: userId,
    username,
    email: `${username}@demo.com`
  };
};

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', async (data) => {
    const { roomId, userId, userName } = data;
    
    socket.join(roomId);
    
    if (!activeRooms.has(roomId)) {
      activeRooms.set(roomId, new Set());
    }
    activeRooms.get(roomId).add({ userId, userName, socketId: socket.id });
    
    socket.emit('joined-room', { roomId, userId });
    socket.to(roomId).emit('user-joined', { userId, userName });

    // Send current room state
    const roomUsers = Array.from(activeRooms.get(roomId));
    io.to(roomId).emit('room-users', roomUsers);
  });

  socket.on('document-change', async (data) => {
    const { roomId, operation, content } = data;
    
    // Broadcast to all users in the room except sender
    socket.to(roomId).emit('document-change', {
      operation,
      content,
      userId: socket.id,
      timestamp: Date.now()
    });
  });

  socket.on('cursor-position', (data) => {
    const { roomId, position } = data;
    socket.to(roomId).emit('cursor-position', {
      userId: socket.id,
      position
    });
  });

  socket.on('disconnect', async () => {
    console.log('User disconnected:', socket.id);
    
    // Find and remove user from all rooms
    for (const [roomId, users] of activeRooms.entries()) {
      const userToRemove = Array.from(users).find(user => user.socketId === socket.id);
      if (userToRemove) {
        users.delete(userToRemove);
        
        // Notify other users
        socket.to(roomId).emit('user-left', { userId: userToRemove.userId });
        
        // Clean up empty rooms
        if (users.size === 0) {
          activeRooms.delete(roomId);
        }
        
        break;
      }
    }
  });
});

// REST API Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'Server is running', timestamp: new Date().toISOString() });
});

// Simple auth routes for demo
app.post('/api/auth/register', (req, res) => {
  const { username, email, password } = req.body;
  const user = authenticateUser(username, password);
  const token = 'demo-token-' + user.id;
  
  res.status(201).json({
    user,
    token
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const username = email.split('@')[0] || 'user';
  const user = authenticateUser(username, password);
  const token = 'demo-token-' + user.id;
  
  res.json({
    user,
    token
  });
});

app.get('/api/auth/me', (req, res) => {
  // For demo, return a dummy user
  res.json({
    id: 'demo-user',
    username: 'demo-user',
    email: 'demo@demo.com'
  });
});

app.post('/api/rooms', (req, res) => {
  const { name, description } = req.body;
  const room = {
    id: Math.random().toString(36).substr(2, 9),
    name,
    description,
    created_at: new Date().toISOString()
  };
  
  res.json(room);
});

app.get('/api/rooms', (req, res) => {
  // Return some demo rooms
  const rooms = [
    {
      id: 'room1',
      name: 'General Discussion',
      description: 'Open collaboration room',
      created_at: new Date().toISOString(),
      creator_name: 'System'
    },
    {
      id: 'room2',
      name: 'Project Planning',
      description: 'Plan your projects together',
      created_at: new Date().toISOString(),
      creator_name: 'System'
    }
  ];
  res.json(rooms);
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log('Demo mode: No database required');
});
