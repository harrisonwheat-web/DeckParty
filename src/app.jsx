import { useState, useEffect, useCallback } from "react";

// ─── CONFIG — fill these in ───────────────────────────────────────────────────
// See SETUP.md for how to obtain these values
const CLIENT_ID = "246789809321-0ve0b7av2saituc0t2j23odc5hqfp33n.apps.googleusercontent.com";        // e.g. 123456.apps.googleusercontent.com
const PLAYLIST_ID = "YPLzFFwzMXkkQuklLGgQ3fyI6_1q5xznmcx&si=6tbT7sS96rNQUIVW";         // e.g. PLxxxxxxxxxxxxxxxx
const SCOPES = "https://www.googleapis.com/auth/youtube";
// ─────────────────────────────────────────────────────────────────────────────

const YOUTUBE_REGEX =
  /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

function extractVideoId(url) {
  const m = url.match(YOUTUBE_REGEX);
  return m ? m[1] : null;
}

async function fetchVideoInfo(videoId) {
  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${videoId}&key=${CLIENT_ID.split(".")[0]}`
  );
  // We'll use oEmbed instead — no API key needed for basic info
  const oEmbed = await fetch(
    `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`
  );
  if (!oEmbed.ok) throw new Error("Video not found");
  return oEmbed.json();
}

async function addToPlaylist(accessToken, playlistId, videoId) {
  const res = await fetch("https://www.googleapis.com/youtube/v3/playlistItems?part=snippet", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      snippet: {
        playlistId,
        resourceId: { kind: "youtube#video", videoId },
        position: 0, // Add at top (Play Next)
      },
    }),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || "Failed to add to playlist");
  }
  return res.json();
}

// ── Particle background ───────────────────────────────────────────────────────
function Particles() {
  const particles = Array.from({ length: 30 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1,
    duration: Math.random() * 20 + 10,
    delay: Math.random() * 10,
  }));
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}>
      {particles.map((p) => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            borderRadius: "50%",
            background: "rgba(255,60,60,0.25)",
            animation: `float ${p.duration}s ${p.delay}s infinite alternate ease-in-out`,
          }}
        />
      ))}
    </div>
  );
}

// ── Queue Item ────────────────────────────────────────────────────────────────
function QueueItem({ item, index }) {
  return (
    <div
      style={{
        display: "flex",
        gap: 14,
        padding: "14px 16px",
        borderRadius: 10,
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.07)",
        animation: `slideIn 0.4s ${index * 0.05}s both ease-out`,
        transition: "background 0.2s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.07)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
    >
      <img
        src={item.thumbnail}
        alt=""
        style={{ width: 88, height: 50, objectFit: "cover", borderRadius: 6, flexShrink: 0 }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "#f0f0f0",
            fontFamily: "'DM Sans', sans-serif",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            marginBottom: 4,
          }}
        >
          {item.title}
        </div>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", fontFamily: "monospace" }}>
          {item.author}
        </div>
      </div>
      <div
        style={{
          fontSize: 11,
          color: "rgba(255,60,60,0.7)",
          fontFamily: "monospace",
          flexShrink: 0,
          alignSelf: "flex-end",
        }}
      >
        ✓ queued
      </div>
    </div>
  );
}

// ── Admin Panel ───────────────────────────────────────────────────────────────
function AdminPanel({ onAuth, isAuthed, onSignOut, playlistId }) {
  const needsConfig = CLIENT_ID === "YOUR_GOOGLE_OAUTH_CLIENT_ID";
  return (
    <div
      style={{
        padding: "14px 20px",
        background: "rgba(255,60,60,0.07)",
        border: "1px solid rgba(255,60,60,0.2)",
        borderRadius: 10,
        marginBottom: 28,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <div>
        <div style={{ fontSize: 11, color: "rgba(255,60,60,0.8)", fontFamily: "monospace", marginBottom: 2 }}>
          OWNER PANEL
        </div>
        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.6)", fontFamily: "'DM Sans', sans-serif" }}>
          {needsConfig
            ? "⚠ Configure CLIENT_ID & PLAYLIST_ID in app.jsx first"
            : isAuthed
            ? `✓ Authenticated · Playlist: ${playlistId.slice(0, 12)}…`
            : "Sign in with the YouTube account that owns the playlist"}
        </div>
      </div>
      {!needsConfig && (
        <button
          onClick={isAuthed ? onSignOut : onAuth}
          style={{
            padding: "8px 18px",
            borderRadius: 8,
            border: "1px solid rgba(255,60,60,0.4)",
            background: isAuthed ? "transparent" : "rgba(255,60,60,0.15)",
            color: "#ff3c3c",
            fontSize: 13,
            fontFamily: "'DM Sans', sans-serif",
            cursor: "pointer",
            transition: "all 0.2s",
          }}
        >
          {isAuthed ? "Sign Out" : "Sign In with Google"}
        </button>
      )}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [url, setUrl] = useState("");
  const [queue, setQueue] = useState([]);
  const [status, setStatus] = useState(null); // {type: 'loading'|'success'|'error', message}
  const [accessToken, setAccessToken] = useState(null);
  const [tokenClient, setTokenClient] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);

  // Load Google Identity Services
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      if (CLIENT_ID === "YOUR_GOOGLE_OAUTH_CLIENT_ID") return;
      const tc = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: SCOPES,
        callback: (resp) => {
          if (resp.error) {
            setStatus({ type: "error", message: "Auth failed: " + resp.error });
            return;
          }
          setAccessToken(resp.access_token);
          setStatus({ type: "success", message: "✓ Signed in! Users can now add videos." });
          setTimeout(() => setStatus(null), 3000);
        },
      });
      setTokenClient(tc);
    };
    document.head.appendChild(script);
  }, []);

  const handleAuth = () => tokenClient?.requestAccessToken();
  const handleSignOut = () => {
    setAccessToken(null);
    setStatus(null);
  };

  const handleSubmit = async () => {
    if (!url.trim()) return;
    if (!accessToken) {
      setStatus({ type: "error", message: "The playlist owner must sign in first (Admin panel)" });
      return;
    }

    const videoId = extractVideoId(url);
    if (!videoId) {
      setStatus({ type: "error", message: "Couldn't find a YouTube video ID in that URL" });
      return;
    }

    setStatus({ type: "loading", message: "Fetching video info…" });

    try {
      const info = await fetchVideoInfo(videoId);
      setStatus({ type: "loading", message: "Adding to playlist…" });
      await addToPlaylist(accessToken, PLAYLIST_ID, videoId);

      setQueue((q) => [
        {
          videoId,
          title: info.title,
          author: info.author_name,
          thumbnail: info.thumbnail_url,
          addedAt: new Date().toISOString(),
        },
        ...q,
      ]);
      setUrl("");
      setStatus({ type: "success", message: `✓ "${info.title}" added to the queue!` });
      setTimeout(() => setStatus(null), 4000);
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    }
  };

  const isAuthed = !!accessToken;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;600&display=swap');

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
          background: #0a0a0b;
          min-height: 100vh;
          color: white;
        }

        @keyframes float {
          from { transform: translateY(0px) scale(1); opacity: 0.3; }
          to   { transform: translateY(-40px) scale(1.4); opacity: 0.6; }
        }

        @keyframes slideIn {
          from { opacity: 0; transform: translateX(-16px); }
          to   { opacity: 1; transform: translateX(0); }
        }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.5; }
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .submit-btn {
          background: #ff3c3c;
          border: none;
          color: white;
          padding: 14px 28px;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 18px;
          letter-spacing: 1.5px;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s;
          white-space: nowrap;
        }
        .submit-btn:hover { background: #ff5555; transform: translateY(-1px); }
        .submit-btn:active { transform: translateY(0); }
        .submit-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

        input[type="text"]:focus { outline: none; }

        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,60,60,0.3); border-radius: 2px; }
      `}</style>

      <Particles />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          maxWidth: 680,
          margin: "0 auto",
          padding: "48px 24px 80px",
        }}
      >
        {/* Header */}
        <div style={{ animation: "fadeUp 0.6s both", marginBottom: 48 }}>
          <div
            style={{
              fontSize: 11,
              letterSpacing: 4,
              color: "rgba(255,60,60,0.7)",
              fontFamily: "monospace",
              marginBottom: 8,
              textTransform: "uppercase",
            }}
          >
            Shared Playlist
          </div>
          <h1
            style={{
              fontFamily: "'Bebas Neue', sans-serif",
              fontSize: "clamp(52px, 10vw, 80px)",
              lineHeight: 0.95,
              letterSpacing: 2,
              background: "linear-gradient(135deg, #ffffff 40%, rgba(255,60,60,0.8))",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
              marginBottom: 12,
            }}
          >
            DROP A VIDEO
          </h1>
          <p
            style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 15,
              color: "rgba(255,255,255,0.45)",
              lineHeight: 1.6,
            }}
          >
            Paste any YouTube link below. It'll be added to the top of the shared playlist instantly.
          </p>
        </div>

        {/* Admin toggle */}
        <div style={{ animation: "fadeUp 0.6s 0.1s both", marginBottom: 20, textAlign: "right" }}>
          <button
            onClick={() => setShowAdmin((v) => !v)}
            style={{
              background: "none",
              border: "none",
              color: "rgba(255,255,255,0.25)",
              fontSize: 12,
              fontFamily: "monospace",
              cursor: "pointer",
              letterSpacing: 1,
            }}
          >
            {showAdmin ? "▲ hide admin" : "▼ owner admin"}
          </button>
        </div>

        {/* Admin Panel */}
        {showAdmin && (
          <div style={{ animation: "fadeUp 0.3s both" }}>
            <AdminPanel
              onAuth={handleAuth}
              isAuthed={isAuthed}
              onSignOut={handleSignOut}
              playlistId={PLAYLIST_ID}
            />
          </div>
        )}

        {/* URL Input */}
        <div
          style={{
            animation: "fadeUp 0.6s 0.2s both",
            display: "flex",
            gap: 10,
            marginBottom: 16,
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              flex: 1,
              minWidth: 260,
              position: "relative",
              display: "flex",
              alignItems: "center",
            }}
          >
            <span
              style={{
                position: "absolute",
                left: 14,
                fontSize: 16,
                color: "rgba(255,255,255,0.3)",
                pointerEvents: "none",
              }}
            >
              ▶
            </span>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              placeholder="https://youtube.com/watch?v=..."
              style={{
                width: "100%",
                padding: "14px 14px 14px 38px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 10,
                color: "white",
                fontSize: 14,
                fontFamily: "'DM Sans', sans-serif",
                transition: "border 0.2s, background 0.2s",
              }}
              onFocus={(e) => {
                e.target.style.border = "1px solid rgba(255,60,60,0.5)";
                e.target.style.background = "rgba(255,255,255,0.07)";
              }}
              onBlur={(e) => {
                e.target.style.border = "1px solid rgba(255,255,255,0.1)";
                e.target.style.background = "rgba(255,255,255,0.05)";
              }}
            />
          </div>
          <button
            className="submit-btn"
            onClick={handleSubmit}
            disabled={status?.type === "loading" || !url.trim()}
          >
            {status?.type === "loading" ? "…" : "ADD TO QUEUE"}
          </button>
        </div>

        {/* Status message */}
        {status && (
          <div
            style={{
              animation: "fadeUp 0.3s both",
              padding: "10px 16px",
              borderRadius: 8,
              marginBottom: 20,
              fontSize: 13,
              fontFamily: "'DM Sans', sans-serif",
              background:
                status.type === "error"
                  ? "rgba(255,60,60,0.1)"
                  : status.type === "success"
                  ? "rgba(60,255,120,0.08)"
                  : "rgba(255,255,255,0.05)",
              border: `1px solid ${
                status.type === "error"
                  ? "rgba(255,60,60,0.3)"
                  : status.type === "success"
                  ? "rgba(60,255,120,0.2)"
                  : "rgba(255,255,255,0.1)"
              }`,
              color:
                status.type === "error"
                  ? "#ff6b6b"
                  : status.type === "success"
                  ? "#5dffa0"
                  : "rgba(255,255,255,0.6)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            {status.type === "loading" && (
              <span
                style={{
                  display: "inline-block",
                  width: 12,
                  height: 12,
                  border: "2px solid rgba(255,255,255,0.2)",
                  borderTop: "2px solid white",
                  borderRadius: "50%",
                  animation: "spin 0.8s linear infinite",
                }}
              />
            )}
            {status.message}
          </div>
        )}

        {/* Divider + Queue */}
        {queue.length > 0 && (
          <div style={{ animation: "fadeUp 0.4s both" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 16,
                marginTop: 8,
              }}
            >
              <div style={{ height: 1, flex: 1, background: "rgba(255,255,255,0.07)" }} />
              <span
                style={{
                  fontSize: 11,
                  fontFamily: "monospace",
                  color: "rgba(255,255,255,0.3)",
                  letterSpacing: 2,
                }}
              >
                ADDED THIS SESSION · {queue.length}
              </span>
              <div style={{ height: 1, flex: 1, background: "rgba(255,255,255,0.07)" }} />
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {queue.map((item, i) => (
                <QueueItem key={item.videoId + item.addedAt} item={item} index={i} />
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {queue.length === 0 && (
          <div
            style={{
              textAlign: "center",
              padding: "48px 0",
              color: "rgba(255,255,255,0.15)",
              fontFamily: "'DM Sans', sans-serif",
              fontSize: 14,
              animation: "fadeUp 0.6s 0.4s both",
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 10 }}>🎬</div>
            No videos added yet — be the first!
          </div>
        )}

        {/* Footer */}
        <div
          style={{
            marginTop: 60,
            textAlign: "center",
            fontSize: 11,
            fontFamily: "monospace",
            color: "rgba(255,255,255,0.12)",
            letterSpacing: 1,
          }}
        >
          POWERED BY YOUTUBE DATA API V3
        </div>
      </div>
    </>
  );
}
