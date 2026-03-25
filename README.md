# Real-Time Collaboration App

A real-time collaborative document editing application built with Node.js, WebSockets (Socket.io), Redis, PostgreSQL, and React.

## Features

- **Real-time collaboration**: Multiple users can edit documents simultaneously
- **Live user presence**: See who's currently active in the room
- **Cursor tracking**: Track other users' cursor positions
- **Room-based collaboration**: Join different collaboration rooms
- **Persistent storage**: Documents saved in PostgreSQL
- **Session management**: Redis for real-time data and session storage

## Tech Stack

### Backend
- **Node.js** - Server runtime
- **Express.js** - Web framework
- **Socket.io** - Real-time WebSocket communication
- **PostgreSQL** - Primary database for persistent data
- **Redis** - In-memory data store for session management and caching

### Frontend
- **React** - User interface framework
- **Socket.io-client** - WebSocket client for real-time communication

## Installation

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL
- Redis
- npm or yarn

### Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd real-time-collaboration-app
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your database and Redis credentials:
   ```
   PORT=3001
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=collaboration_app
   DB_USER=postgres
   DB_PASSWORD=your_password
   REDIS_HOST=localhost
   REDIS_PORT=6379
   ```

4. **Set up PostgreSQL database**
   ```sql
   CREATE DATABASE collaboration_app;
   ```

5. **Start Redis server**
   ```bash
   redis-server
   ```

6. **Run the application**
   ```bash
   # Demo mode (no database required)
   node server/index-simple.js
   
   # Or with database (requires setup)
   npm run server:dev  # Backend server
   npm run client:dev  # Frontend development server
   ```

## Usage

1. Open your browser and navigate to `http://localhost:3000`
2. Register a new account or login
3. Enter a room ID and click "Join Room"
4. Multiple users can join the same room ID to collaborate in real-time

## API Endpoints

### REST API
- `GET /api/health` - Health check endpoint
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user info
- `GET /api/rooms` - Get all rooms
- `POST /api/rooms` - Create a new room

### WebSocket Events

#### Client to Server
- `join-room` - Join a collaboration room
- `document-change` - Send document changes
- `cursor-position` - Send cursor position updates

#### Server to Client
- `joined-room` - Confirmation of room join
- `user-joined` - Notification when a user joins
- `user-left` - Notification when a user leaves
- `room-users` - Updated list of active users
- `document-change` - Document changes from other users
- `cursor-position` - Cursor position updates from other users

## Database Schema

### Tables
- `users` - User information
- `rooms` - Collaboration rooms
- `documents` - Document content and metadata
- `room_members` - Room membership and permissions

## Development

### Project Structure
```
real-time-collaboration-app/
├── server/                 # Backend server code
│   ├── index.js           # Main server file (production)
│   ├── index-simple.js    # Demo server file (no database)
│   ├── auth.js            # Authentication utilities
│   └── database.js        # Database configuration and initialization
├── client/                # React frontend
│   ├── src/
│   │   ├── App.js         # Main React component
│   │   ├── App.css        # Main styling
│   │   └── components/    # React components
│   │       ├── Auth.js    # Authentication component
│   │       └── Auth.css   # Auth component styling
│   └── package.json       # Frontend dependencies
├── package.json           # Root package.json and scripts
├── .env.example           # Environment variables template
├── .gitignore             # Git ignore patterns
├── DEPLOYMENT.md          # Deployment instructions
└── README.md              # This file
```

### Scripts
- `npm start` - Start production server
- `npm run install:all` - Install all dependencies (root and client)
- `npm run server:dev` - Run backend only in development
- `npm run client:dev` - Run frontend only in development
- `npm run build` - Build frontend for production

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License
