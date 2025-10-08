"use client";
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
    const [autoConsent, setAutoConsent] = useState(false);
    const [isAutoSending, setIsAutoSending] = useState(false);
    const [autoMessageStatus, setAutoMessageStatus] = useState(null);
    const [lastAiReason, setLastAiReason] = useState(null);
    const [autoReplyEnabled, setAutoReplyEnabled] = useState(false);
    const isGeminiAvailable = process.env.NEXT_PUBLIC_GEMINI_AVAILABLE === "true";

    const floatingHearts = useMemo(() => (
        [
            { id: "heart-1", left: "8%", bottom: "12%", size: "text-6xl", delay: "0s", duration: "19s", soft: false, pulse: true },
            { id: "heart-2", left: "18%", bottom: "22%", size: "text-4xl", delay: "1.5s", duration: "15s", soft: true },
            { id: "heart-3", left: "28%", bottom: "6%", size: "text-5xl", delay: "3s", duration: "21s", soft: false },
            { id: "heart-4", left: "72%", bottom: "14%", size: "text-6xl", delay: "0.8s", duration: "18s", soft: false, pulse: true },
            { id: "heart-5", left: "62%", bottom: "26%", size: "text-4xl", delay: "2.4s", duration: "16s", soft: true },
            { id: "heart-6", left: "85%", bottom: "18%", size: "text-5xl", delay: "4s", duration: "22s", soft: false },
            { id: "heart-7", left: "42%", bottom: "18%", size: "text-3xl", delay: "6s", duration: "20s", soft: true },
        ]
    ), []);

    const hasMessages = chat.length > 0;

    const getDisplayName = (user) => {
        if (!user) return "Guest";
        if (typeof user === "string") return user;
        if (user.username) return user.username;
        if (user.name) return user.name;
        if (user.displayName) return user.displayName;
        if (user.id) return user.id;
        if (user.userId) return user.userId;
        return "Guest";
    };

    // Comprehensive user interaction detection
    useEffect(() => {
        const handleUserInteraction = () => {
            setUserInteracted(true);
            // Remove all event listeners once user has interacted
            document.removeEventListener('click', handleUserInteraction);
            document.removeEventListener('keydown', handleUserInteraction);
            document.removeEventListener('touchstart', handleUserInteraction);
        };

        // Listen for multiple types of user interaction
        document.addEventListener('click', handleUserInteraction);
        document.addEventListener('keydown', handleUserInteraction);
        document.addEventListener('touchstart', handleUserInteraction);

        return () => {
            document.removeEventListener('click', handleUserInteraction);
            document.removeEventListener('keydown', handleUserInteraction);
            document.removeEventListener('touchstart', handleUserInteraction);
        };
    }, []);

    useEffect(() => {
        if (!isGeminiAvailable) {
            setAutoConsent(false);
            return;
        }
        if (typeof window === "undefined") return;
        const storedConsent = window.localStorage.getItem("autoMessageConsent");
        if (storedConsent !== null) {
            setAutoConsent(storedConsent === "true");
        }
    }, [isGeminiAvailable]);

    useEffect(() => {
        if (!isGeminiAvailable) return;
        if (typeof window === "undefined") return;
        window.localStorage.setItem("autoMessageConsent", autoConsent ? "true" : "false");
    }, [autoConsent, isGeminiAvailable]);

    // Socket event listeners
    useEffect(() => {
        if (!socket) return;

        const handleConnect = () => console.log("Connected to server");
        const handleMessage = (data) => {
            setChat(prev => [...prev, data]);
            // Only play notification if user has interacted
            if (notificationTone.current && userInteracted) {
                notificationTone.current.play().catch(err => {
                    console.log("Notification sound blocked - user interaction required");
                });
            }
            
            // Auto-reply if enabled and message is from another user
            if (autoReplyEnabled && data.senderId !== userId && data.type === "text") {
                setTimeout(() => {
                    generateAutoReply();
                }, 2000); // 2 second delay for natural feel
            }
        };
        const handleRoomUsers = (users) => setRoomUsers(users);
        const handlePlayVideo = async (videoId, videoTitle) => {
            setVideoId(videoId);
            setVideoTitle(videoTitle);
            if (player) {
                player.loadVideoById(videoId);
                // Only try to autoplay if user has interacted
                if (userInteracted) {
                    try {
                        await player.playVideo();
                        setIsPlaying(true);
                    } catch (error) {
                        console.log("Autoplay prevented - user interaction required");
                        setIsPlaying(false);
                    }
                } else {
                    setIsPlaying(false);
                }
            } else {
                // Don't auto-set playing state without user interaction
                setIsPlaying(false);
            }
        };
        const handlePauseVideo = () => {
            if (player) player.pauseVideo();
            setIsPlaying(false);
        };
        const handleVideoState = async (isPlaying) => {
            if (player) {
                if (isPlaying && userInteracted) {
                    try {
                        await player.playVideo();
                        setIsPlaying(true);
                    } catch (error) {
                        console.log("Autoplay prevented - user interaction required");
                        setIsPlaying(false);
                    }
                } else if (!isPlaying) {
                    player.pauseVideo();
                    setIsPlaying(false);
                } else {
                    // User hasn't interacted yet, don't try to autoplay
                    setIsPlaying(false);
                }
            } else {
                setIsPlaying(isPlaying && userInteracted);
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
                    // Don't autoplay on ready - wait for user interaction
                    event.target.pauseVideo();
                    setIsPlaying(false);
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
                    console.log("Autoplay prevented - click play button to start");
                    setIsPlaying(false);
                }
            } else {
                setIsPlaying(false);
            }
        } else {
            setIsPlaying(false);
        }
    };

    const sendMessage = useCallback((type = "text", content = "") => {
        if (type === "text") {
            const outgoing = content && typeof content === "string" ? content : message;
            const trimmed = outgoing.trim();
            if (!trimmed) return;
            socket.emit("send-message", { roomId, type, message: trimmed, senderId: userId });
            if (!content) {
                setMessage("");
            }
        } else if (type === "media" && content) {
            socket.emit("send-message", { roomId, type, content, senderId: userId });
        }
    }, [message, roomId, userId, socket]);

    const generateAutoReply = useCallback(() => {
        const autoReplies = [
            "That's awesome! 🎵",
            "Love this song! ❤️",
            "Great choice! 😊",
            "This is perfect! 🎶",
            "Amazing! 💕",
            "So good! 🔥",
            "Absolutely! ✨",
            "I agree! 💯",
            "Nice! 👌",
            "Perfect vibe! 🎧",
            "Totally! 💖",
            "Yes! 🙌",
            "Love it! 💜",
            "Awesome! 🌟",
            "So true! 👍"
        ];
        
        const randomReply = autoReplies[Math.floor(Math.random() * autoReplies.length)];
        sendMessage("text", randomReply);
    }, [sendMessage]);

    const handleAutoMessage = useCallback(async () => {
        if (!isGeminiAvailable) {
            setAutoMessageStatus("AI auto-messaging is disabled. Configure GEMINI_API_KEY on the server to enable it.");
            return;
        }
        if (!autoConsent) {
            setAutoMessageStatus("Enable auto-send consent before using auto-message.");
            return;
        }

        if (isAutoSending) return;

        const recentMessages = chat
            .slice(-12)
            .map((msg) => ({
                sender: msg.senderId === userId ? "you" : "friend",
                message: msg.message ?? msg.content ?? "",
                type: msg.type ?? "text",
                timestamp: msg.timestamp ?? null,
            }))
            .filter((entry) => entry.message.trim().length > 0);

        if (recentMessages.length === 0 && message.trim().length === 0) {
            setAutoMessageStatus("There needs to be at least one prior message before auto-messaging.");
            return;
        }

        if (message.trim().length > 0) {
            recentMessages.push({
                sender: "you",
                message: message.trim(),
                type: "text",
                timestamp: new Date().toISOString(),
            });
        }

        setIsAutoSending(true);
        setAutoMessageStatus(null);

        try {
            const response = await fetch("/api/auto-message", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    consentGranted: autoConsent,
                    messages: recentMessages,
                }),
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(data?.message || "Failed to generate auto-message.");
            }

            if (data.requiresHumanReview) {
                setAutoMessageStatus("Conversation flagged for human review before auto-messaging.");
                setLastAiReason(data.reason || data.analysis?.dominantTone || null);
                return;
            }

            if (data.message) {
                sendMessage("text", data.message);
                setLastAiReason(data.reason || null);
                setAutoMessageStatus("Auto-message sent successfully.");
                if (data.analysis?.dominantTone) {
                    console.info("Auto-message tone", data.analysis.dominantTone);
                }
            } else {
                throw new Error("Gemini did not return a message.");
            }
        } catch (error) {
            console.error("handleAutoMessage error", error);
            setAutoMessageStatus(error.message || "Unable to send auto-message.");
        } finally {
            setIsAutoSending(false);
        }
    }, [autoConsent, chat, message, sendMessage, isAutoSending, userId]);

    // Auto-scroll to bottom
    useEffect(() => {
        if (scroll.current) {
            scroll.current.scrollTop = scroll.current.scrollHeight;
        }
    }, [chat]);

    return (
        <>
            <div className="relative min-h-screen w-full overflow-hidden bg-[#0a0314] text-white">
                <div className="absolute inset-0 love-gradient opacity-75"></div>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(236,72,153,0.35),transparent_65%)] mix-blend-screen"></div>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(79,70,229,0.18),transparent_60%)]"></div>
                <audio ref={notificationTone} src="/tone.mp3" preload="auto" />

                <div className="pointer-events-none absolute inset-0">
                    {floatingHearts.map((heart) => (
                        <span
                            key={heart.id}
                            className={`floating-heart ${heart.size} ${heart.soft ? "floating-heart--soft" : ""} ${heart.pulse ? "heart-beating" : ""}`}
                            style={{
                                left: heart.left,
                                bottom: heart.bottom,
                                animationDelay: heart.delay,
                                animationDuration: heart.duration,
                            }}
                        >
                            ♥
                        </span>
                    ))}
                </div>

                <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-10">
                    <header className="glass-panel glow-pulse relative overflow-hidden border border-pink-300/15 px-6 py-6">
                        <div className="absolute inset-0 opacity-30">
                            <div className="h-full w-full bg-[radial-gradient(circle_at_top_right,rgba(244,114,182,0.4),transparent_60%)]"></div>
                        </div>
                        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                            <div className="space-y-2">
                                <div className="flex items-center gap-3">
                                    <span className="text-3xl heart-beating">❤</span>
                                    <h1 className="text-3xl font-bold tracking-tight">LoveTunes Lounge</h1>
                                </div>
                                <p className="text-sm text-pink-100/80">
                                    Share the soundtrack of your hangout, swap quick messages, and keep everyone in perfect sync.
                                </p>
                            </div>
                            <div className="flex flex-col gap-3 text-xs sm:flex-row sm:items-center sm:gap-4 sm:text-sm">
                                <div className="rounded-full border border-pink-300/30 bg-white/5 px-4 py-2 text-pink-100 shadow-inner">
                                    {Math.max(roomUsers.length, 1)} friends connected
                                </div>
                                <div className="rounded-full border border-pink-200/30 bg-white/10 px-4 py-2 font-mono text-pink-50">
                                    #{roomId}
                                </div>
                            </div>
                        </div>
                        {!userInteracted && (
                            <div className="relative z-10 mt-5 flex items-center gap-2 rounded-2xl border border-pink-200/30 bg-white/10 px-4 py-3 text-xs text-pink-100/90">
                                <span className="text-base">🎵</span>
                                Audio unlocks after your first click or tap — press any button when you're ready to vibe together.
                            </div>
                        )}
                    </header>

                    <main className="mt-6 grid flex-1 gap-6 lg:grid-cols-[minmax(0,1fr),320px]">
                        <section className="glass-panel relative flex h-[70vh] flex-col overflow-hidden border border-pink-400/10">
                            <div id="youtube-player" className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"></div>
                            <div className="relative flex-1">
                                <div className="absolute inset-0 overflow-y-auto px-5 py-8" ref={scroll}>
                                    {hasMessages ? (
                                        <div className="space-y-4">
                                            {chat.map((msg, index) => {
                                                const isOwn = msg.senderId === userId;
                                                const key = `${msg.senderId}-${index}`;
                                                return (
                                                    <article key={key} className={`flex ${isOwn ? "justify-end" : "justify-start"} gap-3`}>
                                                        {!isOwn && (
                                                            <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-rose-500/60 to-pink-500/40 shadow-lg">
                                                                <span className="text-lg heart-beating">♥</span>
                                                            </div>
                                                        )}
                                                        <div
                                                            className={`group max-w-[75%] rounded-3xl border px-5 py-3 text-sm leading-relaxed shadow-xl transition-all ${
                                                                isOwn
                                                                    ? "border-white/10 bg-gradient-to-br from-rose-500/95 to-pink-500/80 text-white"
                                                                    : "border-pink-100/10 bg-white/10 text-pink-50"
                                                            }`}
                                                        >
                                                            {msg.type === "text" && (
                                                                <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                                                            )}
                                                            {msg.type === "media" && (
                                                                <div className="space-y-3">
                                                                    {msg.content?.startsWith("data:image") && (
                                                                        <img
                                                                            src={msg.content}
                                                                            alt="Shared memory"
                                                                            className="max-h-64 w-full rounded-2xl border border-white/10 object-cover shadow-lg"
                                                                        />
                                                                    )}
                                                                    {msg.content?.startsWith("data:video") && (
                                                                        <video
                                                                            controls
                                                                            className="max-h-64 w-full rounded-2xl border border-white/10 shadow-lg"
                                                                        >
                                                                            <source src={msg.content} type="video/mp4" />
                                                                            Your browser does not support the video tag.
                                                                        </video>
                                                                    )}
                                                                    {msg.content?.startsWith("blob:") && (
                                                                        <>
                                                                            {msg.content?.includes("image") ? (
                                                                                <img
                                                                                    src={msg.content}
                                                                                    alt="Shared memory"
                                                                                    className="max-h-64 w-full rounded-2xl border border-white/10 object-cover shadow-lg"
                                                                                />
                                                                            ) : msg.content?.includes("video") ? (
                                                                                <video
                                                                                    controls
                                                                                    className="max-h-64 w-full rounded-2xl border border-white/10 shadow-lg"
                                                                                >
                                                                                    <source src={msg.content} type="video/mp4" />
                                                                                    Your browser does not support the video tag.
                                                                                </video>
                                                                            ) : null}
                                                                        </>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </article>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <div className="flex h-full flex-col items-center justify-center text-center text-sm text-pink-100/70">
                                            <span className="mb-4 text-5xl heart-beating">♥</span>
                                            <p>Kick things off with a message or cue up a track for the group.</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="border-t border-pink-200/15 bg-white/5 px-5 py-4">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                    <div className="relative flex-1">
                                        <input
                                            type="text"
                                            value={message}
                                            onChange={(e) => setMessage(e.target.value)}
                                            placeholder="Share something..."
                                            className="w-full rounded-2xl border border-pink-400/20 bg-black/30 px-4 py-3 text-sm text-white placeholder:text-pink-100/40 focus:border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-300/30"
                                            onKeyPress={(e) => e.key === 'Enter' && sendMessage("text")}
                                        />
                                        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-lg text-pink-300/70">
                                            ❤
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => sendMessage("text")}
                                        className="relative flex items-center justify-center rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:from-rose-400 hover:to-pink-400 focus:outline-none focus:ring-2 focus:ring-rose-200/60"
                                    >
                                        <span className="mr-2 text-lg">♥</span>
                                        Send message
                                    </button>
                                </div>
                                <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                                        <label className="flex items-center gap-2 text-xs text-pink-100/70">
                                            <input
                                                type="checkbox"
                                                checked={autoConsent}
                                                onChange={(event) => setAutoConsent(event.target.checked)}
                                                className="h-4 w-4 rounded border-pink-200/40 bg-black/20 text-pink-400 focus:ring-pink-300/40"
                                            />
                                            Auto-message consent
                                        </label>
                                        <label className="flex items-center gap-2 text-xs text-pink-100/70">
                                            <input
                                                type="checkbox"
                                                checked={autoReplyEnabled}
                                                onChange={(event) => setAutoReplyEnabled(event.target.checked)}
                                                className="h-4 w-4 rounded border-pink-200/40 bg-black/20 text-pink-400 focus:ring-pink-300/40"
                                            />
                                            Auto-reply {autoReplyEnabled ? 'ON' : 'OFF'} {autoReplyEnabled && '🤖'}
                                        </label>
                                    </div>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleAutoMessage}
                                            disabled={!autoConsent || isAutoSending}
                                            className="rounded-2xl border border-pink-300/30 bg-gradient-to-r from-purple-500 to-indigo-500 px-5 py-2 text-xs font-semibold text-white shadow-lg transition hover:from-purple-400 hover:to-indigo-400 focus:outline-none focus:ring-2 focus:ring-purple-200/60 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {isAutoSending ? "Generating..." : "Auto-message"}
                                        </button>
                                    </div>
                                </div>
                                {(autoMessageStatus || lastAiReason) && (
                                    <div className="mt-2 space-y-1 text-xs text-pink-100/70">
                                        {autoMessageStatus && <p>{autoMessageStatus}</p>}
                                        {lastAiReason && <p className="text-pink-200/80">Reason: {lastAiReason}</p>}
                                    </div>
                                )}
                            </div>
                        </section>

                        <aside className="glass-panel flex h-[70vh] flex-col justify-between overflow-hidden border border-pink-400/10 p-6">
                            <div className="space-y-5">
                                <div className="rounded-3xl border border-pink-300/20 bg-white/5 p-5">
                                    <span className="text-xs font-semibold uppercase tracking-[0.3em] text-pink-200/60">
                                        Now Playing
                                    </span>
                                    {videoId ? (
                                        <div className="mt-3 space-y-4">
                                            <h3 className="text-base font-semibold text-pink-50">
                                                {videoTitle?.length > 60 ? `${videoTitle.slice(0, 60)}…` : videoTitle}
                                            </h3>
                                            <div className="flex items-center gap-2 text-xs text-pink-100/70">
                                                <span className={`inline-flex h-2 w-2 rounded-full ${isPlaying ? "bg-green-400 animate-pulse" : "bg-pink-200"}`}></span>
                                                {isPlaying ? "Playing in sync" : "Paused & waiting"}
                                            </div>
                                            <button
                                                onClick={() => setmodal(true)}
                                                className="w-full rounded-2xl border border-pink-200/30 bg-gradient-to-r from-pink-500/30 to-purple-500/30 px-4 py-2 text-sm font-medium text-pink-100 transition hover:border-pink-200/60"
                                            >
                                                Change the vibe ♫
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="mt-3 space-y-3 text-sm text-pink-100/80">
                                            <p>Pick the perfect song to soundtrack this moment together.</p>
                                            <button
                                                onClick={() => setmodal(true)}
                                                className="w-full rounded-2xl border border-pink-200/30 bg-white/5 px-4 py-2 text-sm font-medium text-pink-100 transition hover:bg-white/10"
                                            >
                                                Browse tracks together
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="rounded-3xl border border-pink-200/15 bg-white/5 p-5">
                                    <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-pink-200/70">
                                        Roommates
                                    </h3>
                                    <div className="mt-3 space-y-3">
                                        {roomUsers.length === 0 ? (
                                            <p className="text-xs text-pink-100/60">
                                                Invite someone to join and watch the beats sync up.
                                            </p>
                                        ) : (
                                            roomUsers.map((user, index) => (
                                                <div
                                                    key={`${getDisplayName(user)}-${index}`}
                                                    className="flex items-center gap-3 rounded-2xl border border-pink-100/10 bg-black/20 px-3 py-2 text-sm text-pink-50"
                                                >
                                                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-rose-500/50 to-pink-500/40 text-xs font-semibold">
                                                        {(index + 1).toString().padStart(2, "0")}
                                                    </div>
                                                    <span className="truncate">{getDisplayName(user) === socket?.id ? "You" : getDisplayName(user)}</span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-3xl border border-pink-100/10 bg-gradient-to-r from-rose-500/20 via-pink-500/10 to-purple-500/20 p-5 text-sm text-pink-100/85">
                                <p className="leading-relaxed">
                                    Tip: Share a memory, drop a photo, or hit play together to keep the energy high. �
                                </p>
                            </div>
                        </aside>
                    </main>
                </div>
            </div>

            {modal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-lg">
                    <div className="glass-panel relative w-full max-w-2xl overflow-hidden border border-pink-300/20 px-6 py-6">
                        <div className="absolute inset-0 opacity-30">
                            <div className="h-full w-full bg-[radial-gradient(circle_at_top,rgba(244,114,182,0.4),transparent_65%)]"></div>
                        </div>
                        <div className="relative z-10">
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h2 className="text-xl font-semibold text-white">Find the next track</h2>
                                    <p className="mt-1 text-xs text-pink-100/70">
                                        Search YouTube to queue the perfect track for this moment.
                                    </p>
                                </div>
                                <button
                                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-lg text-white transition hover:bg-white/10"
                                    onClick={() => {
                                        setmodal(false);
                                        setSearchResults([]);
                                    }}
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="mt-5 space-y-4">
                                <div className="flex flex-col gap-3 sm:flex-row">
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search for a song, artist, or shared memory..."
                                        className="flex-1 rounded-2xl border border-pink-200/30 bg-black/30 px-4 py-3 text-sm text-white placeholder:text-pink-100/40 focus:border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-300/40"
                                        onKeyPress={(e) => e.key === 'Enter' && searchYouTube(searchQuery)}
                                    />
                                    <button
                                        onClick={() => searchYouTube(searchQuery)}
                                        className="rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:from-rose-400 hover:to-pink-400 disabled:cursor-not-allowed disabled:opacity-60"
                                        disabled={!searchQuery.trim()}
                                    >
                                        🔍 Search
                                    </button>
                                </div>

                                <div className="max-h-64 space-y-2 overflow-y-auto pr-2">
                                    {searchResults.map((video, index) => {
                                        const videoKey = video?.id?.videoId ?? `fallback-${index}`;
                                        return (
                                        <div
                                                key={videoKey}
                                            className="flex items-center justify-between gap-4 rounded-2xl border border-pink-200/20 bg-white/5 px-4 py-3 text-sm text-pink-50 transition hover:border-pink-200/40"
                                        >
                                            <div className="flex-1 pr-3">
                                                <div className="font-medium">{video.snippet.title}</div>
                                                <div className="text-xs text-pink-100/60">{video.snippet.channelTitle}</div>
                                            </div>
                                            <button
                                                onClick={() => handleVideoSelect(video.id.videoId, video.snippet.title)}
                                                className="rounded-xl border border-pink-200/30 bg-gradient-to-r from-green-400/80 to-emerald-500/80 px-4 py-2 text-xs font-semibold text-white transition hover:from-green-400 hover:to-emerald-500"
                                            >
                                                ▶️ Add to room
                                            </button>
                                        </div>
                                        );
                                    })}
                                    {searchResults.length === 0 && searchQuery && (
                                        <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-6 text-center text-sm text-pink-100/75">
                                            No results for "{searchQuery}" yet — try a different keyword.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ChatRoom;