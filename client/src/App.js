import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import Auth from './components/Auth';
import './App.css';

const socket = io('http://localhost:3001', {
  transports: ['websocket', 'polling']
});

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [roomId, setRoomId] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  const [documentContent, setDocumentContent] = useState('');
  const [roomUsers, setRoomUsers] = useState([]);
  const [cursorPositions, setCursorPositions] = useState({});

  useEffect(() => {
    // Check for existing session
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    
    if (savedToken && savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setUser(userData);
        setIsAuthenticated(true);
      } catch (error) {
        console.error('Error parsing saved user data:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    socket.on('joined-room', (data) => {
      console.log('Joined room:', data);
      setIsJoined(true);
    });

    socket.on('user-joined', (data) => {
      console.log('User joined:', data);
    });

    socket.on('user-left', (data) => {
      console.log('User left:', data);
    });

    socket.on('room-users', (users) => {
      setRoomUsers(users);
    });

    socket.on('document-change', (data) => {
      setDocumentContent(data.content);
    });

    socket.on('cursor-position', (data) => {
      setCursorPositions(prev => ({
        ...prev,
        [data.userId]: data.position
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, [isAuthenticated]);

  const handleAuthSuccess = (userData, userToken) => {
    setUser(userData);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setIsAuthenticated(false);
    setIsJoined(false);
    setRoomId('');
    setDocumentContent('');
    socket.disconnect();
  };

  const joinRoom = () => {
    if (roomId && user) {
      socket.emit('join-room', {
        roomId: roomId.trim(),
        userId: user.id,
        userName: user.username
      });
    }
  };

  const handleDocumentChange = (e) => {
    const newContent = e.target.value;
    setDocumentContent(newContent);
    
    socket.emit('document-change', {
      roomId,
      operation: 'insert',
      content: newContent
    });
  };

  const handleCursorChange = (e) => {
    const position = e.target.selectionStart;
    socket.emit('cursor-position', {
      roomId,
      position
    });
  };

  if (!isAuthenticated) {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  if (!isJoined) {
    return (
      <div className="App">
        <div className="join-room">
          <div className="user-info">
            <span>Welcome, {user.username}!</span>
            <button onClick={handleLogout} className="logout-btn">Logout</button>
          </div>
          <h1>Real-Time Collaboration App</h1>
          <div className="form-group">
            <input
              type="text"
              placeholder="Room ID"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="input-field"
            />
          </div>
          <button onClick={joinRoom} className="join-btn">
            Join Room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <div className="collaboration-space">
        <div className="sidebar">
          <div className="user-header">
            <h3>Room: {roomId}</h3>
            <div className="user-info">
              <span>{user.username}</span>
              <button onClick={handleLogout} className="logout-btn">Logout</button>
            </div>
          </div>
          <div className="users-list">
            <h4>Active Users ({roomUsers.length})</h4>
            {roomUsers.map((userItem, index) => (
              <div key={index} className="user-item">
                <span className="user-avatar">👤</span>
                <span>{userItem.userName}</span>
              </div>
            ))}
          </div>
        </div>
        
        <div className="editor-container">
          <h2>Collaborative Document</h2>
          <textarea
            value={documentContent}
            onChange={handleDocumentChange}
            onSelect={handleCursorChange}
            placeholder="Start typing to collaborate..."
            className="document-editor"
          />
          
          <div className="cursor-indicators">
            {Object.entries(cursorPositions).map(([userId, position]) => (
              <div key={userId} className="cursor-indicator">
                User {userId} at position {position}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
