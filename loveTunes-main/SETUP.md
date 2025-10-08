# LoveTunes Setup Instructions

## YouTube API Setup

### 1. Get YouTube API Credentials

1. **Visit Google Cloud Console**: https://console.cloud.google.com/
2. **Create a new project**:
   - Click "Select a project" → "New Project"
   - Name: "LoveTunes-API" (or any name you prefer)
   - Click "Create"

3. **Enable YouTube Data API v3**:
   - Navigate to "APIs & Services" → "Library"
   - Search for "YouTube Data API v3"
   - Click on it and press "Enable"

4. **Create API Key**:
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "API Key"
   - Copy the generated API key

5. **Secure Your API Key** (Recommended):
   - Click on your API key to edit it
   - Under "API restrictions":
     - Select "Restrict key"
     - Choose "YouTube Data API v3"
   - Under "Website restrictions":
     - Add `http://localhost:3000/*` (for development)
     - Add your production domain if deploying

### 2. Configure Environment Variables

1. **Open the `.env.local` file** in the project root
2. **Replace** `YOUR_YOUTUBE_API_KEY_HERE` with your actual API key:
   ```
   NEXT_PUBLIC_YOUTUBE_API=your_actual_api_key_here
   ```
3. **Save the file**

### 3. Start the Application

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### 4. Test the Setup

1. Open http://localhost:3000
2. Create a room
3. Click the music icon
4. Try searching for a song
5. If successful, you should see search results

## Server Setup (Optional)

If you want to run your own server instead of using the hosted one:

1. **Navigate to server directory**:
   ```bash
   cd server
   npm install
   ```

2. **Start the server**:
   ```bash
   npm run dev
   ```

3. **Update client configuration**:
   - In `src/app/_components/chat/page.js`
   - Change the socket connection from:
     ```javascript
     const socket = useMemo(() => io("https://lovetunes-1.onrender.com"), []);
     ```
   - To:
     ```javascript
     const socket = useMemo(() => io("http://localhost:3001"), []);
     ```

## Troubleshooting

- **API Key Error**: Make sure your API key is valid and YouTube Data API v3 is enabled
- **CORS Error**: Check that your domain is added to API key restrictions
- **Network Error**: Verify your internet connection and API quotas
- **Socket Connection**: Ensure the server is running on the correct port

## Security Notes

- Never commit your `.env.local` file to Git
- Restrict your API key to specific APIs and domains
- Monitor your API usage in Google Cloud Console