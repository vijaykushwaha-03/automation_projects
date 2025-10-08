# LoveTunes Local Development Guide

## Quick Setup (5 Minutes)

### Step 1: Get YouTube API Key
1. Go to https://console.cloud.google.com/
2. Create new project → Enable "YouTube Data API v3"
3. Create API Key → Copy it

### Step 2: Configure API Key
1. Open `.env.local` file
2. Replace `YOUR_YOUTUBE_API_KEY_HERE` with your key

### Step 3: Install Dependencies
```bash
npm install
cd server && npm install && cd ..
```

### Step 4: Start Application
**Option A: Use Startup Script (Recommended)**
```bash
start-lovetunes.bat
```

**Option B: Manual Start**
```bash
# Terminal 1 - Server
cd server
node server.js

# Terminal 2 - Frontend  
npm run dev
```

### Step 5: Open App
- Go to http://localhost:3000
- Create a room and test music search!

## Troubleshooting

### YouTube API Issues
- Error 400: Check if API key is correct in `.env.local`
- Quota exceeded: You've hit daily API limits
- No results: Check internet connection

### Server Connection Issues  
- Check if port 3001 is free
- Restart both server and frontend
- Check Windows firewall settings

### General Issues
- Clear browser cache
- Restart terminals
- Check Node.js version (needs v16+)

## Features to Test

1. **Room Creation**: Create and join rooms
2. **Music Search**: Search for songs using YouTube
3. **Sync Playback**: Play/pause with multiple users
4. **Chat**: Send text messages
5. **Media Sharing**: Share images/videos in chat

## Development Tips

- Server logs show connection status
- F12 Developer Tools show frontend errors
- Check Network tab for API call issues
- Server restarts automatically with nodemon

## File Structure
```
src/app/page.js              # Home page (create/join rooms)
src/app/_components/chat/    # Main room component
server/server.js             # Socket.IO backend
.env.local                   # Your API configuration
```

Enjoy your local LoveTunes experience! 🎵