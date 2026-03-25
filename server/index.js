const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const { pool, initializeDatabase } = require('./database');
const { authenticateToken, loginUser, registerUser, generateToken } = require('./auth');
const redis = require('redis');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Initialize database
initializeDatabase();

// Middleware
app.use(cors());
app.use(express.json());

// Redis connection
const redisClient = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
});

redisClient.on('error', (err) => {
  console.error('Redis Error:', err);
});

redisClient.connect();

// Store active rooms and users
const activeRooms = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join-room', async (data) => {
    const { roomId, userId, userName } = data;
    
    socket.join(roomId);
    
    if (!activeRooms.has(roomId)) {
      activeRooms.set(roomId, new Set());
    }
    activeRooms.get(roomId).add({ userId, userName, socketId: socket.id });

    // Store user in Redis for session management
    await redisClient.hSet(`room:${roomId}:users`, socket.id, JSON.stringify({ userId, userName }));
    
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

    // Store document state in Redis
    await redisClient.set(`room:${roomId}:document`, JSON.stringify(content));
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
        
        // Remove from Redis
        await redisClient.hDel(`room:${roomId}:users`, socket.id);
        
        // Notify other users
        socket.to(roomId).emit('user-left', { userId: userToRemove.userId });
        
        // Clean up empty rooms
        if (users.size === 0) {
          activeRooms.delete(roomId);
          await redisClient.del(`room:${roomId}:document`);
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

// Authentication routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    
    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Username, email, and password are required' });
    }

    const user = await registerUser(username, email, password);
    const token = generateToken(user.id);
    
    res.status(201).json({
      user: { id: user.id, username: user.username, email: user.email },
      token
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await loginUser(email, password);
    const token = generateToken(user.id);
    
    res.json({
      user: { id: user.id, username: user.username, email: user.email },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(401).json({ error: error.message });
  }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, username, email FROM users WHERE id = $1',
      [req.user.userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user data' });
  }
});

app.post('/api/rooms', authenticateToken, async (req, res) => {
  const { name, description } = req.body;
  
  try {
    const result = await pool.query(
      'INSERT INTO rooms (name, description, created_by) VALUES ($1, $2, $3) RETURNING *',
      [name, description, req.user.userId]
    );
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error creating room:', error);
    res.status(500).json({ error: 'Failed to create room' });
  }
});

app.get('/api/rooms', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.*, u.username as creator_name 
      FROM rooms r 
      LEFT JOIN users u ON r.created_by = u.id 
      ORDER BY r.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching rooms:', error);
    res.status(500).json({ error: 'Failed to fetch rooms' });
  }
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
