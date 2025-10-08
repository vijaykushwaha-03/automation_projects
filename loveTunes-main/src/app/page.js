"use client";
import { useRouter } from "next/navigation";
import React, { useMemo, useState } from "react";

const Page = () => {
  const router = useRouter();
  const [roomId, setRoomId] = useState("");

  const floatingHearts = useMemo(
    () => [
      { id: "hero-heart-1", left: "12%", bottom: "15%", size: "text-6xl", delay: "0s", duration: "18s", soft: false },
      { id: "hero-heart-2", left: "22%", bottom: "30%", size: "text-4xl", delay: "1.5s", duration: "16s", soft: true },
      { id: "hero-heart-3", left: "38%", bottom: "10%", size: "text-5xl", delay: "3s", duration: "20s", soft: false },
      { id: "hero-heart-4", left: "68%", bottom: "12%", size: "text-6xl", delay: "0.8s", duration: "19s", soft: false },
      { id: "hero-heart-5", left: "78%", bottom: "28%", size: "text-4xl", delay: "2.4s", duration: "17s", soft: true },
      { id: "hero-heart-6", left: "88%", bottom: "18%", size: "text-5xl", delay: "4s", duration: "21s", soft: false },
    ],
    []
  );

  const features = useMemo(
    () => [
      {
        id: "sync",
        icon: "🎶",
        title: "Stay perfectly in sync",
        description: "Watch YouTube together in harmony—pause, play, and keep everyone on the same beat.",
      },
      {
        id: "chat",
        icon: "�",
        title: "Chat without missing a beat",
        description: "Swap real-time messages, share photos or videos, and keep the conversation flowing.",
      },
      {
        id: "playlist",
        icon: "🎼",
        title: "Build a shared queue",
        description: "Queue tracks, discover new songs together, and replay the moments that matter.",
      },
      {
        id: "private",
        icon: "🔐",
        title: "Private, invite-only rooms",
        description: "Share a room code with your crew and keep the session just for the people who matter.",
      },
      {
        id: "anywhere",
        icon: "�",
        title: "Hang out from anywhere",
        description: "Different cities or time zones? LoveTunes keeps friends close no matter the distance.",
      },
      {
        id: "vibes",
        icon: "✨",
        title: "All the cozy vibes",
        description: "Soft gradients, floating hearts, and ambient glow set the mood for any hangout.",
      },
    ],
    []
  );

  const handleCreateRoom = () => {
    const newRoom = `room-${Math.random().toString(36).substring(7)}`;
    router.push(`/room/${newRoom}`);
  };

  const handleJoinRoom = () => {
    const trimmed = roomId.trim();
    if (!trimmed) return;
    router.push(`/room/${trimmed}`);
  };

  const isJoinDisabled = roomId.trim().length === 0;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080315] text-white">
      <div className="absolute inset-0 love-gradient opacity-80"></div>
      <div className="absolute right-[-20%] top-[-30%] h-[70rem] w-[70rem] rounded-full bg-rose-500/20 blur-3xl"></div>
      <div className="absolute left-[-10%] bottom-[-20%] h-[55rem] w-[55rem] rounded-full bg-purple-500/20 blur-3xl"></div>

      <div className="pointer-events-none absolute inset-0">
        {floatingHearts.map((heart) => (
          <span
            key={heart.id}
            className={`floating-heart ${heart.size} ${heart.soft ? "floating-heart--soft" : ""}`}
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

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center justify-center px-4 py-14 sm:px-6 lg:px-12">
        <div className="max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-pink-200/30 bg-white/10 px-5 py-2 text-xs font-semibold uppercase tracking-[0.35em] text-pink-100/80">
            LoveTunes
          </span>
          <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Spin the <span className="bg-gradient-to-r from-rose-400 via-pink-300 to-purple-400 bg-clip-text text-transparent">soundtrack</span> for your next hangout
          </h1>
          <p className="mt-4 text-sm text-pink-100/80 sm:text-base">
            Create a private room for friends, family, or your favorite people. Sync playlists, chat in real time, and lounge together in glowing neon vibes.
          </p>
        </div>

        <div className="mt-12 flex w-full flex-col gap-6 lg:flex-row">
          <div className="glass-panel flex w-full flex-col gap-4 rounded-3xl border border-pink-200/20 p-6 lg:w-1/2">
            <div>
              <h2 className="text-lg font-semibold">Start a cozy room</h2>
              <p className="mt-1 text-sm text-pink-100/70">
                We'll spin up a room code for you—share it with your people and let the music set the vibe.
              </p>
            </div>
            <button
              onClick={handleCreateRoom}
              className="rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:from-rose-400 hover:to-pink-400 focus:outline-none focus:ring-2 focus:ring-rose-200/60"
            >
              Create a room ♥
            </button>
          </div>

          <div className="glass-panel flex w-full flex-col gap-4 rounded-3xl border border-pink-200/20 p-6 lg:w-1/2">
            <div>
              <h2 className="text-lg font-semibold">Join an existing room</h2>
              <p className="mt-1 text-sm text-pink-100/70">
                Already have a code? Drop it below and jump right into your shared listening lounge.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                placeholder="Enter room code"
                className="w-full rounded-2xl border border-pink-400/20 bg-black/30 px-4 py-3 text-sm text-white placeholder:text-pink-100/40 focus:border-pink-200 focus:outline-none focus:ring-2 focus:ring-pink-300/30"
                onKeyPress={(e) => e.key === "Enter" && handleJoinRoom()}
              />
              <button
                onClick={handleJoinRoom}
                disabled={isJoinDisabled}
                className="rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition hover:from-purple-400 hover:to-indigo-400 focus:outline-none focus:ring-2 focus:ring-purple-200/60 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Join room 💗
              </button>
            </div>
            <p className="text-xs text-pink-100/60">
              Tip: Room codes are case-sensitive—copy & paste to keep everyone connected.
            </p>
          </div>
        </div>

        <div className="mt-16 grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.id}
              className="glass-panel h-full rounded-3xl border border-white/10 px-5 py-6 transition hover:border-pink-200/30"
            >
              <div className="text-2xl">{feature.icon}</div>
              <h3 className="mt-3 text-lg font-semibold text-white">{feature.title}</h3>
              <p className="mt-2 text-sm text-pink-100/75">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Page;