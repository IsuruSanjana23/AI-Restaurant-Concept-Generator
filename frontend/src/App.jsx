import { useCallback, useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const API_BASE = "http://localhost:8000";

const SUGGESTIONS = [
  "Create an Italian restaurant concept with a rooftop theme",
  "What's a unique Japanese fusion idea for downtown?",
  "Give me a Mexican street food concept with modern twist",
  "Design a French bistro for a coastal town",
];

const QUICK_CUISINES = ["Italian", "Japanese", "Mexican", "Indian", "French", "Thai", "Korean", "Mediterranean"];
const STORAGE_KEY = "chef-table-conversations-v1";

function sanitizeConversation(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = Number(raw.id);
  if (!Number.isFinite(id)) return null;

  const messages = Array.isArray(raw.messages)
    ? raw.messages
        .filter((msg) => msg && typeof msg === "object")
        .map((msg) => ({
          role: msg.role === "assistant" ? "assistant" : "user",
          text: typeof msg.text === "string" ? msg.text : "",
          typing: Boolean(msg.typing),
          restaurantData: msg.restaurantData && typeof msg.restaurantData === "object" ? msg.restaurantData : undefined,
        }))
        .filter((msg) => msg.typing || msg.text || msg.restaurantData)
    : [];

  return { id, messages };
}

function loadPersistedState() {
  if (typeof window === "undefined") {
    const convo = newConvo();
    return { conversations: [convo], activeId: convo.id };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const convo = newConvo();
      return { conversations: [convo], activeId: convo.id };
    }

    const parsed = JSON.parse(raw);
    const conversations = Array.isArray(parsed?.conversations)
      ? parsed.conversations.map(sanitizeConversation).filter(Boolean)
      : [];

    if (conversations.length === 0) {
      const convo = newConvo();
      return { conversations: [convo], activeId: convo.id };
    }

    const maxId = conversations.reduce((max, c) => Math.max(max, c.id), 0);
    convCounter = Math.max(convCounter, maxId);

    const requestedActiveId = Number(parsed?.activeId);
    const activeId = conversations.some((c) => c.id === requestedActiveId)
      ? requestedActiveId
      : conversations[0].id;

    return { conversations, activeId };
  } catch {
    const convo = newConvo();
    return { conversations: [convo], activeId: convo.id };
  }
}

function parseMenuItems(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

function RestaurantCard({ data }) {
  const items = parseMenuItems(data.menu_items);

  return (
    <div style={{
      background: "rgba(255,248,235,0.6)",
      border: "1px solid #d4b896",
      borderRadius: 14,
      padding: "20px 24px",
      marginTop: 12,
      position: "relative",
      overflow: "hidden"
    }}>
      <div style={{
        position: "absolute", top: -20, right: -20,
        width: 100, height: 100, borderRadius: "50%",
        background: "radial-gradient(circle, rgba(200,98,42,0.12) 0%, transparent 70%)"
      }}/>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 6 }}>
        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: 22, fontWeight: 700, color: "#1e0f05", margin: 0, lineHeight: 1.2 }}>
          {data.restaurant_name}
        </h3>
        {data.theme && (
          <span style={{
            background: "#1e0f05", color: "#f5e6d3",
            borderRadius: 20, padding: "3px 12px",
            fontSize: 10, fontFamily: "'DM Sans', sans-serif",
            fontWeight: 600, letterSpacing: "0.1em",
            textTransform: "uppercase", flexShrink: 0,
            maxWidth: 260, overflowWrap: "anywhere", lineHeight: 1.35
          }}>{data.theme}</span>
        )}
      </div>
      {data.tagline && (
        <p style={{ fontFamily: "'Playfair Display', serif", fontStyle: "italic", color: "#8c5a2e", fontSize: 13, margin: "0 0 16px", lineHeight: 1.5 }}>
          "{data.tagline}"
        </p>
      )}
      {items.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", color: "#a06030", margin: "0 0 8px" }}>
            Menu Highlights
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            {items.map((item, i) => (
              <span key={i} style={{
                background: "#fff3e0", color: "#8c4a1a",
                border: "1px solid #e8c9a0",
                borderRadius: 100, padding: "3px 10px",
                fontSize: 11, fontFamily: "'DM Sans', sans-serif"
              }}>{item}</span>
            ))}
          </div>
        </div>
      )}
      {data.location_suggestion && (
        <div style={{ display: "flex", gap: 7, alignItems: "flex-start", borderTop: "1px solid #e0c8a8", paddingTop: 12 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, marginTop: 1 }}>
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="#a06030"/>
          </svg>
          <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12, color: "#5c3a1a", margin: 0, lineHeight: 1.5 }}>
            {data.location_suggestion}
          </p>
        </div>
      )}
    </div>
  );
}

function TypingDots() {
  return (
    <div style={{ display: "flex", gap: 4, alignItems: "center", padding: "4px 0" }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{
          width: 7, height: 7, borderRadius: "50%",
          background: "#c8622a",
          animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite`
        }}/>
      ))}
    </div>
  );
}

function Message({ msg }) {
  const isUser = msg.role === "user";

  return (
    <div style={{
      display: "flex",
      flexDirection: isUser ? "row-reverse" : "row",
      gap: 12,
      padding: "6px 0",
      animation: "fadeUp 0.3s ease"
    }}>
      {!isUser && (
        <div style={{
          width: 34, height: 34, borderRadius: "50%",
          background: "linear-gradient(135deg, #c8622a 0%, #8c3a10 100%)",
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0, marginTop: 2
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M12 3C7 3 3 6.6 3 11c0 2.4 1.2 4.5 3.1 6L5 21l4.4-1.4C10.5 20.2 11.2 20.3 12 20.3c5 0 9-3.6 9-8.3C21 6.6 17 3 12 3z" fill="white" fillOpacity="0.9"/>
          </svg>
        </div>
      )}
      <div style={{ maxWidth: "78%", display: "flex", flexDirection: "column", gap: 4 }}>
        {!isUser && (
          <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, fontWeight: 600, color: "#c8622a", letterSpacing: "0.06em", textTransform: "uppercase", paddingLeft: 2 }}>
            Chef AI
          </span>
        )}
        <div style={{
          background: isUser ? "#1e0f05" : "rgba(255,252,248,0.95)",
          border: isUser ? "none" : "1px solid #ddc9a8",
          borderRadius: isUser ? "18px 18px 4px 18px" : "4px 18px 18px 18px",
          padding: "11px 16px",
          fontFamily: "'DM Sans', sans-serif",
          fontSize: 14,
          color: isUser ? "#f5e6d3" : "#2c1a0e",
          lineHeight: 1.65,
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere"
        }}>
          {msg.typing ? (
            <TypingDots />
          ) : isUser ? (
            msg.text
          ) : (
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.text}</ReactMarkdown>
          )}
        </div>
        {msg.restaurantData ? <RestaurantCard data={msg.restaurantData} /> : null}
      </div>
      {isUser && (
        <div style={{
          width: 34, height: 34, borderRadius: "50%",
          background: "#3d2010",
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0, marginTop: 2
        }}>
          <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, fontWeight: 600, color: "#f5e6d3" }}>Y</span>
        </div>
      )}
    </div>
  );
}

function HistoryItem({ convo, active, onClick }) {
  const preview = convo.messages.find((m) => m.role === "user")?.text || "New conversation";

  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "block", width: "100%", textAlign: "left",
        background: active ? "rgba(200,98,42,0.15)" : "none",
        border: "none",
        borderRadius: 8,
        padding: "10px 12px",
        cursor: "pointer",
        transition: "background 0.15s",
        marginBottom: 2
      }}
      onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = "rgba(255,255,255,0.06)"; }}
      onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = "none"; }}
    >
      <p style={{
        fontFamily: "'DM Sans', sans-serif", fontSize: 13,
        color: active ? "#f5c88a" : "#d4b896",
        margin: "0 0 2px",
        overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis",
        maxWidth: 180
      }}>{preview}</p>
      <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "#7a5a3a", margin: 0 }}>
        {convo.messages.length} message{convo.messages.length !== 1 ? "s" : ""}
      </p>
    </button>
  );
}

let convCounter = 0;
function newConvo() {
  return { id: ++convCounter, messages: [] };
}

export default function App() {
  const initialStateRef = useRef(null);
  if (initialStateRef.current === null) {
    initialStateRef.current = loadPersistedState();
  }

  const [conversations, setConversations] = useState(initialStateRef.current.conversations);
  const [activeId, setActiveId] = useState(initialStateRef.current.activeId);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const activeConvo = conversations.find((c) => c.id === activeId);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }, []);

  const updateConvo = useCallback((id, updater) => {
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, messages: updater(c.messages) } : c)));
  }, []);

  const sendMessage = useCallback(async (text) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setInput("");
    setLoading(true);

    const userMsg = { role: "user", text: trimmed };
    const typingMsg = { role: "assistant", text: "", typing: true };

    updateConvo(activeId, (msgs) => [...msgs, userMsg, typingMsg]);
    scrollToBottom();

    try {
      const res = await fetch(`${API_BASE}/agent`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed })
      });

      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();

      let restaurantData = null;
      if (data.restaurant_name || data.restaurant) {
        restaurantData = data.restaurant || data;
      }

      const replyText = data.response || data.message || JSON.stringify(data, null, 2);

      updateConvo(activeId, (msgs) => {
        const copy = [...msgs];
        copy[copy.length - 1] = { role: "assistant", text: replyText, restaurantData };
        return copy;
      });
    } catch {
      updateConvo(activeId, (msgs) => {
        const copy = [...msgs];
        copy[copy.length - 1] = {
          role: "assistant",
          text: "I couldn't reach the kitchen right now. Please make sure the server is running and try again.",
        };
        return copy;
      });
    }

    setLoading(false);
    scrollToBottom();
    inputRef.current?.focus();
  }, [loading, activeId, updateConvo, scrollToBottom]);

  const handleGenerate = useCallback(async (cuisine) => {
    const trimmed = cuisine.trim();
    if (!trimmed || loading) return;

    setLoading(true);

    const userMsg = { role: "user", text: `Generate a restaurant concept for ${trimmed} cuisine` };
    const typingMsg = { role: "assistant", text: "", typing: true };

    updateConvo(activeId, (msgs) => [...msgs, userMsg, typingMsg]);
    scrollToBottom();

    try {
      const res = await fetch(`${API_BASE}/generate-restaurant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cuisine: trimmed })
      });

      if (!res.ok) throw new Error("Server error");
      const data = await res.json();

      updateConvo(activeId, (msgs) => {
        const copy = [...msgs];
        copy[copy.length - 1] = {
          role: "assistant",
          text: `Here’s a fresh ${trimmed} restaurant concept I’ve crafted for you:`,
          restaurantData: data
        };
        return copy;
      });
    } catch {
      updateConvo(activeId, (msgs) => {
        const copy = [...msgs];
        copy[copy.length - 1] = { role: "assistant", text: "Failed to generate the concept. Please check the server." };
        return copy;
      });
    }

    setLoading(false);
    scrollToBottom();
  }, [loading, activeId, updateConvo, scrollToBottom]);

  const startNewConvo = () => {
    const c = newConvo();
    setConversations((prev) => [c, ...prev]);
    setActiveId(c.id);
    setInput("");
    inputRef.current?.focus();
  };

  const isEmpty = !activeConvo || activeConvo.messages.length === 0;

  useEffect(() => {
    if (typeof window === "undefined") return;

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        conversations,
        activeId,
      }),
    );
  }, [conversations, activeId]);

  useEffect(() => {
    scrollToBottom();
  }, [activeConvo?.messages.length, scrollToBottom]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,500&family=DM+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #root { height: 100%; }
        body { background: #120800; overflow: hidden; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(200,98,42,0.3); border-radius: 4px; }
        @keyframes bounce { 0%,60%,100%{transform:translateY(0)} 30%{transform:translateY(-6px)} }
        @keyframes fadeUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:none} }
        textarea { resize: none; }
        .send-btn {
          background: #c8622a; border: none; border-radius: 10px;
          width: 38px; height: 38px; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; transition: all 0.15s;
        }
        .send-btn:hover:not(:disabled) { background: #a84e20; transform: scale(1.05); }
        .send-btn:disabled { background: #6b4030; cursor: not-allowed; opacity: 0.5; }
        .suggestion-btn {
          background: rgba(255,252,248,0.06);
          border: 1px solid rgba(200,160,100,0.25);
          border-radius: 10px;
          padding: 10px 14px;
          cursor: pointer;
          font-family: 'DM Sans', sans-serif;
          font-size: 12px;
          color: #c8a870;
          text-align: left;
          transition: all 0.15s;
          line-height: 1.4;
        }
        .suggestion-btn:hover { background: rgba(200,98,42,0.12); border-color: rgba(200,98,42,0.4); color: #f5c88a; }
        .cuisine-pill {
          background: rgba(255,252,248,0.07);
          border: 1px solid rgba(200,160,100,0.2);
          border-radius: 100px;
          padding: 6px 14px;
          font-family: 'DM Sans', sans-serif;
          font-size: 12px;
          color: #c8a870;
          cursor: pointer;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .cuisine-pill:hover { background: rgba(200,98,42,0.18); color: #f5d4a0; border-color: #c8622a; }
        .input-area {
          background: rgba(255,252,248,0.07);
          border: 1px solid rgba(200,160,100,0.3);
          border-radius: 14px;
          display: flex;
          align-items: flex-end;
          gap: 10px;
          padding: 10px 12px;
          transition: border-color 0.15s;
        }
        .input-area:focus-within { border-color: rgba(200,98,42,0.6); }
        .chat-input {
          flex: 1; background: none; border: none; outline: none;
          font-family: 'DM Sans', sans-serif; font-size: 14px;
          color: #f5e6d3; line-height: 1.5;
          max-height: 120px; overflow-y: auto;
        }
        .chat-input::placeholder { color: #7a5a3a; }
        .markdown-response :is(h1,h2,h3,h4,h5,h6) {
          font-family: 'Playfair Display', serif;
          color: #1e0f05;
          margin: 0 0 8px;
          line-height: 1.25;
        }
        .markdown-response h2 { font-size: 18px; }
        .markdown-response h3 { font-size: 15px; }
        .markdown-response p,
        .markdown-response ul,
        .markdown-response ol {
          font-family: 'DM Sans', sans-serif;
          color: #2c1a0e;
          line-height: 1.65;
          margin: 0;
        }
        .markdown-response ul,
        .markdown-response ol { padding-left: 18px; }
        .markdown-response li + li { margin-top: 4px; }
        .markdown-response blockquote {
          margin: 10px 0;
          padding: 10px 12px;
          border-left: 3px solid #c8622a;
          background: rgba(255,243,224,0.8);
          border-radius: 0 10px 10px 0;
        }
        .markdown-response code {
          background: rgba(200,98,42,0.1);
          padding: 1px 5px;
          border-radius: 6px;
        }
      `}</style>

      <div style={{ display: "flex", height: "100vh", background: "#120800", overflow: "hidden" }}>
        <div style={{
          width: sidebarOpen ? 280 : 0,
          minWidth: sidebarOpen ? 280 : 0,
          overflow: "hidden",
          transition: "width 0.25s ease, min-width 0.25s ease",
          background: "#0d0500",
          borderRight: "1px solid rgba(200,160,100,0.12)",
          display: "flex",
          flexDirection: "column"
        }}>
          <div style={{ padding: "20px 16px 12px", borderBottom: "1px solid rgba(200,160,100,0.1)" }}>
            <div style={{ marginBottom: 16 }}>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 9, letterSpacing: "0.18em", textTransform: "uppercase", color: "#c8622a", fontWeight: 600, marginBottom: 4 }}>Restaurant AI</p>
              <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 700, color: "#f5e6d3", lineHeight: 1.2 }}>Chef's Table</h1>
            </div>
            <button type="button" onClick={startNewConvo} style={{
              display: "flex", alignItems: "center", gap: 8, width: "100%",
              background: "rgba(200,98,42,0.15)", border: "1px solid rgba(200,98,42,0.3)",
              borderRadius: 10, padding: "9px 12px", cursor: "pointer",
              fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "#f5c88a",
              transition: "all 0.15s"
            }} onMouseEnter={(e) => e.currentTarget.style.background = "rgba(200,98,42,0.25)"} onMouseLeave={(e) => e.currentTarget.style.background = "rgba(200,98,42,0.15)"}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M12 5v14M5 12h14" stroke="#c8622a" strokeWidth="2.5" strokeLinecap="round"/>
              </svg>
              New Concept
            </button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "12px 8px" }}>
            {conversations.filter((c) => c.messages.length > 0).length > 0 && (
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 10, color: "#5a3a20", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", padding: "4px 4px 8px" }}>
                Recent
              </p>
            )}
            {conversations.filter((c) => c.messages.length > 0).map((c) => (
              <HistoryItem key={c.id} convo={c} active={c.id === activeId} onClick={() => setActiveId(c.id)} />
            ))}
          </div>

          <div style={{ padding: "12px 16px", borderTop: "1px solid rgba(200,160,100,0.1)" }}>
            <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "#5a3a20" }}>Powered by LangChain</p>
          </div>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 12,
            padding: "14px 20px",
            borderBottom: "1px solid rgba(200,160,100,0.1)",
            background: "rgba(13,5,0,0.6)",
            backdropFilter: "blur(8px)"
          }}>
            <button type="button" onClick={() => setSidebarOpen((o) => !o)} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", flexDirection: "column", gap: 4, padding: 4 }}>
              {[0, 1, 2].map((i) => <div key={i} style={{ width: 18, height: 1.5, background: "#a07050", borderRadius: 2 }} />)}
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#c8622a", boxShadow: "0 0 6px #c8622a" }} />
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 13, color: "#c8a870", fontWeight: 500 }}>
                Chef AI · Restaurant Concept Agent
              </span>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "24px 0" }}>
            <div style={{ maxWidth: 860, margin: "0 auto", padding: "0 24px" }}>
              {isEmpty ? (
                <div style={{ textAlign: "center", paddingTop: 48, animation: "fadeUp 0.5s ease" }}>
                  <div style={{
                    width: 64, height: 64, borderRadius: "50%",
                    background: "linear-gradient(135deg, #c8622a 0%, #6b2e0a 100%)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    margin: "0 auto 20px",
                    boxShadow: "0 0 32px rgba(200,98,42,0.3)"
                  }}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
                      <path d="M12 3C7 3 3 6.6 3 11c0 2.4 1.2 4.5 3.1 6L5 21l4.4-1.4C10.5 20.2 11.2 20.3 12 20.3c5 0 9-3.6 9-8.3C21 6.6 17 3 12 3z" fill="white" fillOpacity="0.95"/>
                    </svg>
                  </div>
                  <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: 28, fontWeight: 700, color: "#f5e6d3", marginBottom: 8 }}>
                    What shall we create today?
                  </h2>
                  <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 14, color: "#8c6040", marginBottom: 36, lineHeight: 1.6 }}>
                    Ask me to design a restaurant concept, suggest a menu, or pick a cuisine below to get started.
                  </p>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 28 }}>
                    {QUICK_CUISINES.map((c) => (
                      <button type="button" key={c} className="cuisine-pill" onClick={() => handleGenerate(c)}>
                        {c}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, maxWidth: 680, margin: "0 auto" }}>
                    {SUGGESTIONS.map((s, i) => (
                      <button type="button" key={i} className="suggestion-btn" onClick={() => sendMessage(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeConvo.messages.map((msg, i) => <Message key={i} msg={msg} />)
              )}
              <div ref={bottomRef} />
            </div>
          </div>

          <div style={{
            padding: "16px 24px 20px",
            background: "rgba(13,5,0,0.7)",
            backdropFilter: "blur(8px)",
            borderTop: "1px solid rgba(200,160,100,0.1)"
          }}>
            <div style={{ maxWidth: 860, margin: "0 auto" }}>
              {!isEmpty && (
                <div style={{ display: "flex", gap: 6, marginBottom: 10, flexWrap: "wrap" }}>
                  {QUICK_CUISINES.slice(0, 5).map((c) => (
                    <button type="button" key={c} className="cuisine-pill" style={{ fontSize: 11, padding: "4px 10px" }} onClick={() => handleGenerate(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              )}
              <div className="input-area">
                <textarea
                  ref={inputRef}
                  className="chat-input"
                  placeholder="Ask Chef AI anything about restaurant concepts…"
                  value={input}
                  rows={1}
                  onChange={(e) => {
                    setInput(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage(input);
                    }
                  }}
                />
                <button type="button" className="send-btn" disabled={loading || !input.trim()} onClick={() => sendMessage(input)}>
                  {loading ? (
                    <div style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  )}
                </button>
              </div>
              <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 11, color: "#4a2e18", textAlign: "center", marginTop: 8 }}>
                Chef AI can make mistakes. Always verify restaurant concepts independently.
              </p>
            </div>
          </div>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </>
  );
}
