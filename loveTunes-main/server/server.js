console.log("⚡ Starting LoveTunes Server...");

// Performance optimizations
process.env.NODE_ENV = process.env.NODE_ENV || 'development';

const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  },
  transports: ['websocket', 'polling'],
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000,
  upgradeTimeout: 30000,
  maxHttpBufferSize: 1e6
});

const PORT = 3001;

httpServer.listen(PORT, () => {
  console.log("🚀 MyTunes Server running on http://localhost:" + PORT);
  console.log("✅ Ready for connections!");
});
  
  let roomVideoState = {};  // Store the current video state per room
  let roomMessages = {};  // Store the messages per room
  
  io.on("connection", (socket) => {
    console.log("👤 User connected:", socket.id.substring(0,8));
  
    // Handle user joining a room
    socket.on("join-room", (roomId) => {
      socket.join(roomId);
      console.log(`🏠 User ${socket.id.substring(0,8)} joined room: ${roomId}`);
      
      // Emit to room with user count
      const users = getUsersInRoom(roomId);
      io.to(roomId).emit("room-users", users);
  
      // Send current video state to the new user
      if (roomVideoState[roomId]) {
        const { videoId, isPlaying } = roomVideoState[roomId];
        socket.emit("play-video", videoId);
        socket.emit("video-state", isPlaying);
      }
  
      // Send previous messages to the new user
      if (roomMessages[roomId] && roomMessages[roomId].length > 0) {
        roomMessages[roomId].forEach(msg => {
          socket.emit("receive-message", msg);
        });
      }
    });
  
    // Handle video play event
    socket.on("play-video", (roomId, videoId, videoTitle) => {
      if (!videoId) {
        console.error("❌ Undefined videoId received");
        return;
      }
  
      console.log(`🎵 Playing: ${videoTitle || 'Unknown'} in room ${roomId}`);
  
      roomVideoState[roomId] = { videoId, isPlaying: true, videoTitle };
      io.to(roomId).emit("play-video", videoId, videoTitle);
      io.to(roomId).emit("video-state", true);
    });
  
    // Handle video pause event
    socket.on("pause-video", (roomId) => {
      if (!roomVideoState[roomId]) {
        console.error(`Room ${roomId} video state not found`);
        return;
      }
  
      roomVideoState[roomId].isPlaying = false;
      io.to(roomId).emit("pause-video");
      io.to(roomId).emit("video-state", false);
    });
  
    // Handle message sending
    socket.on("send-message", (data) => {
      const { roomId, message, senderId, type, content } = data;

      if (!roomMessages[roomId]) {
        roomMessages[roomId] = [];
      }

      // Store the message with type
      const messageData = { type, message, senderId, content, timestamp: Date.now() };
      roomMessages[roomId].push(messageData);

      // Keep only last 50 messages per room to prevent memory bloat
      if (roomMessages[roomId].length > 50) {
        roomMessages[roomId] = roomMessages[roomId].slice(-50);
      }

      // Broadcast the message to everyone in the room
      io.to(roomId).emit("receive-message", messageData);
      
      const messagePreview = type === 'text' ? message?.substring(0,20) : type;
      const sender = `User ${senderId.substring(0,8)}`;
      console.log(`💬 ${sender} in room ${roomId}: ${messagePreview}`);
    });    // Handle user disconnection
    socket.on("disconnect", (reason) => {
      console.log(`👋 User ${socket.id.substring(0,8)} disconnected: ${reason}`);
    });
  });
  
  // Helper function to get users in a room
  function getUsersInRoom(roomId) {
    const clients = io.sockets.adapter.rooms.get(roomId);
    return clients ? Array.from(clients) : [];
  }
  