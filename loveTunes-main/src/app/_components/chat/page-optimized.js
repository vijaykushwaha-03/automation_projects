"use client";
import Image from "next/image";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";

// Generate simple ID without uuid library for better performance
const generateId = () => `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

const ChatRoom = ({ roomId }) => {
    const socket = useMemo(() => io("http://localhost:3001"), []);
    const [message, setMessage] = useState("");
    const [chat, setChat] = useState([]);
    const [userId, setUserId] = useState(() => generateId());
    const [roomUsers, setRoomUsers] = useState([]);
    const [videoId, setVideoId] = useState("");
    const [player, setPlayer] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState([]);
    const [videoTitle, setVideoTitle] = useState("Unknown video");
    const scroll = useRef()
    const [modal, setmodal] = useState(false);
    const [userInteracted, setUserInteracted] = useState(false);
    const notificationTone = useRef(null);

    // Simplified user interaction detection
    useEffect(() => {
        const handleUserInteraction = () => {
            setUserInteracted(true);
            document.removeEventListener('click', handleUserInteraction);
        };
        document.addEventListener('click', handleUserInteraction);
        return () => document.removeEventListener('click', handleUserInteraction);
    }, []);

    // Socket event listeners
    useEffect(() => {
        if (!socket) return;

        const handleConnect = () => console.log("Connected to server");
        const handleMessage = (data) => {
            setChat(prev => [...prev, data]);
            if (notificationTone.current) {
                notificationTone.current.play().catch(err => console.error("Error playing tone:", err));
            }
        };
        const handleRoomUsers = (users) => setRoomUsers(users);
        const handlePlayVideo = async (videoId, videoTitle) => {
            setVideoId(videoId);
            setVideoTitle(videoTitle);
            if (player) {
                player.loadVideoById(videoId);
                try {
                    await player.playVideo();
                    setIsPlaying(true);
                } catch (error) {
                    setIsPlaying(false);
                }
            } else {
                setIsPlaying(true);
            }
        };
        const handlePauseVideo = () => {
            if (player) player.pauseVideo();
            setIsPlaying(false);
        };
        const handleVideoState = async (isPlaying) => {
            setIsPlaying(isPlaying);
            if (player) {
                if (isPlaying) {
                    try {
                        await player.playVideo();
                    } catch (error) {
                        setIsPlaying(false);
                    }
                } else {
                    player.pauseVideo();
                }
            }
        };

        socket.on("connect", handleConnect);
        socket.on("receive-message", handleMessage);
        socket.on("room-users", handleRoomUsers);
        socket.on("play-video", handlePlayVideo);
        socket.on("pause-video", handlePauseVideo);
        socket.on("video-state", handleVideoState);

        socket.emit("join-room", roomId);

        return () => {
            socket.off("connect", handleConnect);
            socket.off("receive-message", handleMessage);
            socket.off("room-users", handleRoomUsers);
            socket.off("play-video", handlePlayVideo);
            socket.off("pause-video", handlePauseVideo);
            socket.off("video-state", handleVideoState);
        };
    }, [socket, player, roomId]);

    // Optimized YouTube search with fallback mock data
    const searchYouTube = useCallback(async (query) => {
        const API_KEY = process.env.NEXT_PUBLIC_YOUTUBE_API;
        
        if (!API_KEY || API_KEY === 'YOUR_YOUTUBE_API_KEY_HERE') {
            // Mock data for demo
            const mockResults = [
                { id: { videoId: 'dQw4w9WgXcQ' }, snippet: { title: 'Rick Astley - Never Gonna Give You Up', channelTitle: 'RickAstleyVEVO' }},
                { id: { videoId: 'fJ9rUzIMcZQ' }, snippet: { title: 'Queen - Bohemian Rhapsody', channelTitle: 'Queen Official' }},
                { id: { videoId: '9bZkp7q19f0' }, snippet: { title: 'PSY - GANGNAM STYLE', channelTitle: 'officialpsy' }},
            ];
            setSearchResults(mockResults);
            return;
        }
        
        try {
            const response = await fetch(
                `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=5&q=${encodeURIComponent(query)}&key=${API_KEY}`
            );
            const data = await response.json();
            if (data.error) return;
            setSearchResults(data.items || []);
        } catch (error) {
            console.error("Error fetching YouTube data:", error);
        }
    }, []);

    // Lazy load YouTube API only when needed
    useEffect(() => {
        if (!videoId) return;
        
        if (typeof window.YT === "undefined") {
            const script = document.createElement("script");
            script.src = "https://www.youtube.com/iframe_api";
            script.async = true;
            script.onload = () => {
                window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;
            };
            document.body.appendChild(script);
        } else {
            onYouTubeIframeAPIReady();
        }
    }, [videoId]);

    const onYouTubeIframeAPIReady = () => {
        if (!videoId) return;
        
        const newPlayer = new window.YT.Player("youtube-player", {
            height: "1",
            width: "1",
            videoId: videoId,
            playerVars: { autoplay: 0, controls: 0, modestbranding: 1, showinfo: 0, fs: 0, rel: 0 },
            events: {
                onReady: (event) => {
                    setPlayer(event.target);
                    if (isPlaying) event.target.playVideo();
                    else event.target.pauseVideo();
                },
                onStateChange: (event) => {
                    setIsPlaying(event.data === window.YT.PlayerState.PLAYING);
                },
            },
        });
    };

    const handlePlayPause = async () => {
        if (isPlaying) {
            socket.emit("pause-video", roomId);
            if (player) player.pauseVideo();
        } else {
            socket.emit("play-video", roomId, videoId, videoTitle);
            if (player) {
                try {
                    await player.playVideo();
                } catch (error) {
                    console.log("User interaction required");
                }
            }
        }
        setIsPlaying(!isPlaying);
    };

    const handleVideoSelect = async (videoId, videoTitle) => {
        setVideoId(videoId);
        setVideoTitle(videoTitle);
        setmodal(false);
        socket.emit("play-video", roomId, videoId, videoTitle);
        if (player) {
            player.loadVideoById(videoId);
            if (userInteracted) {
                try {
                    await player.playVideo();
                    setIsPlaying(true);
                } catch (error) {
                    setIsPlaying(false);
                }
            }
        }
    };

    const sendMessage = useCallback((type = "text", content = "") => {
        if (type === "text" && message.trim()) {
            socket.emit("send-message", { roomId, type, message, senderId: userId });
            setMessage("");
        } else if (type === "media" && content) {
            socket.emit("send-message", { roomId, type, content, senderId: userId });
        }
    }, [message, roomId, userId, socket]);

    // Auto-scroll to bottom
    useEffect(() => {
        if (scroll.current) {
            scroll.current.scrollTop = scroll.current.scrollHeight;
        }
    }, [chat]);

    return (
        <>
            <div className="flex flex-col h-screen w-screen bg-black text-white py-2 relative overflow-hidden overflow-y-hidden">
                <div className="h-[800px] w-[800px] bg-purple-800 rounded-full blur-3xl opacity-25 absolute bottom-0 -left-32"></div>
                <audio ref={notificationTone} src="/tone.mp3" preload="auto" />
                <div className="h-[400px] w-[400px] bg-purple-800 rounded-full blur-3xl opacity-25 absolute top-0 -right-32"></div>
                
                <div className="text-white font-semibold text-center py-2 text-sm">
                    <p>{roomUsers.length} users</p>
                    <p>Share code: {roomId}</p>
                </div>

                <div className="max-w-screen-lg w-full mx-auto rounded-xl relative z-10 lg:px-0 px-5">
                    <div className="flex w-full items-center justify-between lg:py-5 py-2 px-5 bg-purple-600 rounded-xl z-20">
                        <div className="flex items-center space-x-3">
                            {videoId ? (
                                <div className="flex items-center space-x-3">
                                    <span className="text-sm">{videoTitle?.length > 30 ? videoTitle?.slice(0, 30) + "..." : videoTitle}</span>
                                    <button
                                        className={`px-4 py-2 ${isPlaying ? "bg-green-600 hover:bg-green-700" : "bg-blue-600 hover:bg-blue-700"} text-white rounded-lg transition-colors`}
                                        onClick={handlePlayPause}
                                    >
                                        {isPlaying ? "⏸️ Pause" : "▶️ Play"}
                                    </button>
                                    {!userInteracted && (
                                        <span className="text-xs text-yellow-200">Click to enable audio</span>
                                    )}
                                </div>
                            ) : (
                                <span className="text-gray-200">🎵 No music selected</span>
                            )}
                        </div>
                        <Image src="/music.png" alt="music" width={30} height={30} className="cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setmodal(true)} />
                    </div>

                    <div id="youtube-player" className="mb-4"></div>

                    <div className="lg:h-[520px] h-[500px] overflow-y-scroll flex flex-col gap-4 py-10 lg:px-8 px-2 rounded-xl z-10" ref={scroll}>
                        {chat.map((msg, index) => (
                            <div key={index} className={`flex items-center ${msg.senderId === userId ? "justify-end" : "justify-start"}`}>
                                {msg.senderId !== userId && (
                                    <Image src="/heart.png" alt="User" width={40} height={40} className="mr-2 rounded-full bg-purple-500 p-2" />
                                )}
                                <div className={`py-2 px-4 max-w-xs rounded-lg ${msg.senderId === userId ? "bg-purple-400 text-white" : "bg-purple-600"}`}>
                                    {msg.type === "text" && <div>{msg.message}</div>}
                                    {msg.type === "media" && (
                                        <>
                                            {msg.content?.startsWith("data:image") && (
                                                <img src={msg.content} alt="Shared media" className="max-w-full rounded-lg" />
                                            )}
                                            {msg.content?.startsWith("data:video") && (
                                                <video controls className="max-w-full rounded-lg">
                                                    <source src={msg.content} type="video/mp4" />
                                                </video>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="flex flex-row items-center space-x-5">
                        <input
                            type="text"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Type a message..."
                            className="w-full p-3 border border-gray-300 bg-transparent rounded-lg text-white sm:mb-0"
                            onKeyPress={(e) => e.key === 'Enter' && sendMessage("text")}
                        />
                        <button
                            onClick={() => sendMessage("text")}
                            className="px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600"
                        >
                            Send
                        </button>
                    </div>
                </div>
            </div>

            {modal && (
                <div className="fixed top-0 left-0 w-full h-full flex items-center justify-center bg-black bg-opacity-90 z-50">
                    <div className="bg-gray-900 rounded-xl p-6 w-full max-w-2xl mx-4 max-h-[80vh] overflow-hidden">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold text-white">🎵 Find Your Music</h2>
                            <button 
                                className="text-gray-400 hover:text-white text-2xl" 
                                onClick={() => {setmodal(false); setSearchResults([]);}}
                            >
                                ✕
                            </button>
                        </div>
                        <div className="flex flex-col space-y-4">
                            <div className="flex space-x-2">
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search for a song, artist, or album..."
                                    className="flex-1 p-3 border border-gray-600 bg-gray-800 text-white rounded-lg focus:outline-none focus:border-purple-500"
                                    onKeyPress={(e) => e.key === 'Enter' && searchYouTube(searchQuery)}
                                />
                                <button
                                    onClick={() => searchYouTube(searchQuery)}
                                    className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                                    disabled={!searchQuery.trim()}
                                >
                                    🔍 Search
                                </button>
                            </div>

                            <div className="mt-4 max-h-64 overflow-y-auto">
                                {searchResults.map((video) => (
                                    <div key={video.id.videoId} className="flex items-center justify-between mb-3 p-3 bg-gray-800 rounded-lg">
                                        <div className="flex-1 text-white pr-4">
                                            <div className="font-medium text-sm">{video.snippet.title}</div>
                                            <div className="text-xs text-gray-400 mt-1">{video.snippet.channelTitle}</div>
                                        </div>
                                        <button
                                            onClick={() => handleVideoSelect(video.id.videoId, video.snippet.title)}
                                            className="px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg text-sm transition-colors"
                                        >
                                            ▶️ Select
                                        </button>
                                    </div>
                                ))}
                                {searchResults.length === 0 && searchQuery && (
                                    <div className="text-gray-400 text-center py-4">
                                        No results found for "{searchQuery}"
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ChatRoom;