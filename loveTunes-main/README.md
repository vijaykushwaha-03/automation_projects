# 🎵 MyTunes - Personal Music App

A personal real-time music streaming and chat application where you and your friends can create rooms, share YouTube music, and chat together synchronously.

**"Your Personal Music Experience"**

## ✨ Features

- 🏠 **Room Management**: Create and join private music rooms
- 🎵 **Synchronized Music**: Watch YouTube videos together in real-time
- 💬 **Real-time Chat**: Text messaging with media sharing support
- 🔍 **Music Search**: Search and select YouTube videos
- 🎨 **Modern UI**: Beautiful purple gradient design with animations
- 🤖 **AI Auto-Messaging**: Optional Gemini-powered assistant that drafts short, positive replies when you give consent

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- YouTube Data API v3 key from Google Cloud Console

### 1. Setup YouTube API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable "YouTube Data API v3"
4. Create an API Key
5. Copy your API key

### 2. Configure Environment

1. Open `.env.local` file in the project root
2. Replace `YOUR_YOUTUBE_API_KEY_HERE` with your actual API key:
   ```bash
   NEXT_PUBLIC_YOUTUBE_API=your_actual_youtube_api_key_here
   ```
3. Add your Google Gemini API key so the auto-messaging assistant can send drafts:
   ```bash
   GEMINI_API_KEY=your_gemini_key_here
   # Optional: override the default Gemini model
   # GEMINI_MODEL=gemini-1.5-flash
   ```

### 3. Install & Run

```bash
# Install frontend dependencies
npm install

# Install server dependencies
cd server
npm install
cd ..

# Start the Socket.IO server (Terminal 1)
cd server
node server.js

# Start the Next.js app (Terminal 2)
npm run dev
```

### 4. Open Application

- Frontend: http://localhost:3000
- Server: http://localhost:3001

### 5. Or Use Quick Start Script
```bash
start-mytunes.bat
```

## 🎮 How to Use

1. **Create a Room**: Click "Create a room" on the homepage
2. **Share Room Code**: Share the room code with friends
3. **Add Music**: Click the music icon to search and select YouTube videos
4. **Chat**: Send messages and media files
5. **Sync Playback**: Everyone in the room can control play/pause

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React 19, TailwindCSS
- **Backend**: Node.js, Express, Socket.IO
- **APIs**: YouTube Data API v3, YouTube IFrame API
- **Real-time**: WebSocket connections via Socket.IO
- **AI**: Google Gemini (Gemini 1.5 Flash by default)

## 📁 Project Structure

```
loveTunes-main/
├── src/app/              # Next.js frontend
├── server/               # Socket.IO backend
├── public/               # Static assets
└── .env.local           # Environment variables
```

## 🔧 Development Notes

- The app runs locally only (no deployment configurations)
- Server runs on port 3001, frontend on port 3000
- Real-time synchronization via WebSocket
- YouTube API quota limits apply

## 🎯 Perfect For

- Personal music sessions with friends
- Family music time
- Study groups with background music
- Virtual hangouts
- Music discovery with close ones

## 🤖 Auto-Messaging Assistant

- Toggle the **Auto-message consent** switch in any room to allow the assistant to act on your behalf.
- When you click **Auto-message**, the last few chat messages are sent securely to the backend.
- The backend runs light-weight sentiment analysis, crafts a prompt, and calls the Gemini API with the system instructions above.
- You instantly see the generated message, along with a short reason explaining the tone Gemini picked. The message is delivered to the room automatically.
- Every auto-send is logged on the server with the message, reason, timestamp, and a snapshot of the analysed context, so you can audit anytime.
- If the conversation feels tense (strongly negative sentiment), the assistant switches to a calm tone and flags it for manual review instead of auto-sending.

## 📄 License

This is a personal project for educational and private use only. Not for commercial distribution.