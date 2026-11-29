import { useEffect, useRef, useState } from "react";
import { ArrowUp, Sparkles, Plus, X, Menu, Github, Mail, Bot, ChevronDown } from "lucide-react";

const starterPrompts = [
  "Help me brainstorm a business idea",
  "Explain how AI actually works",
  "Help me build something creative"
];

export default function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activePanel, setActivePanel] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [apiReady, setApiReady] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    fetch("/api/health").then(r => r.json()).then(d => setApiReady(d.configured)).catch(() => setApiReady(false));
  }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  const fresh = () => { setMessages([]); setError(""); setActivePanel(""); inputRef.current?.focus(); };

  async function send(text = input) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user", content }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput(""); setBusy(true); setError("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next })
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Something went wrong.");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let answer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages([...next, { role: "assistant", content: answer }]);
      }
    } catch (e) {
      setMessages(next);
      setError(e.message || "Couldn't connect to xav.ai.");
    } finally { setBusy(false); inputRef.current?.focus(); }
  }

  function onKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  }

  return <div className="app-shell">
    <div className="grid-glow" />
    <header className="topbar">
      <button className="brand" onClick={fresh} aria-label="xav.ai home">xav<span>.</span>ai</button>
      <div className="top-center"><span className="status-dot" /> your personal AI space</div>
      <button className="mobile-toggle" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Open menu">{mobileMenu ? <X/> : <Menu/>}</button>
      <nav className={mobileMenu ? "nav-links open" : "nav-links"}>
        <button onClick={() => { setActivePanel(activePanel === "contact" ? "" : "contact"); setMobileMenu(false); }}>contact</button>
        <button onClick={() => { setActivePanel(activePanel === "about" ? "" : "about"); setMobileMenu(false); }}>about</button>
      </nav>
    </header>

    {activePanel && <div className="info-panel">
      <button className="panel-close" onClick={() => setActivePanel("")} aria-label="Close"><X size={17}/></button>
      {activePanel === "about" ? <>
        <div className="panel-kicker"><Sparkles size={14}/> A LITTLE ABOUT THE CREATOR</div>
        <h2>Curious by nature.<br/><em>Building for the future.</em></h2>
        <p>I'm someone who's curious about how ideas turn into real things. I'm interested in business, entrepreneurship, technology and creativity — and I'm especially fascinated by artificial intelligence and what people can build with it.</p>
        <p>xav.ai is a small step toward exploring that intersection and making useful technology feel more personal.</p>
      </> : <>
        <div className="panel-kicker"><Mail size={14}/> LET'S CONNECT</div>
        <h2>Have an idea?<br/><em>Let's talk.</em></h2>
        <p>For questions, collaborations or just to say hello, reach me by email.</p>
        <a className="email-link" href="mailto:xaveirr03@gmail.com">xaveirr03@gmail.com <span>↗</span></a>
      </>}
    </div>}

    <main className={messages.length ? "main chat-mode" : "main"}>
      {messages.length === 0 ? <section className="hero">
        <div className="eyebrow"><span className="eyebrow-line"/> THINK. CREATE. EXPLORE. <span className="eyebrow-line"/></div>
        <h1>Your <em>personal</em> ai chatbot</h1>
        <p className="subtitle">start your conversation <span>here</span></p>
        <div className="composer-wrap">
          <div className="composer">
            <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={onKeyDown} placeholder="Ask xav.ai anything..." rows={1} />
            <button className="send-button" onClick={() => send()} disabled={!input.trim() || busy} aria-label="Send message"><ArrowUp size={18}/></button>
          </div>
          <div className="composer-hint">↵ enter to send <span>·</span> shift + ↵ for a new line</div>
        </div>
        <div className="suggestions">
          {starterPrompts.map((p, i) => <button key={p} onClick={() => send(p)}><span>0{i+1}</span>{p}<b>↗</b></button>)}
        </div>
        {apiReady === false && <div className="setup-note"><span className="warning-dot"/> Add your Gemini key to <code>.env</code> to activate the assistant.</div>}
      </section> : <section className="conversation">
        <div className="conversation-top"><span><Bot size={15}/> xav.ai</span><button onClick={fresh}><Plus size={15}/> New chat</button></div>
        <div className="message-list">
          {messages.map((m, i) => <div className={`message ${m.role}`} key={i}>
            <div className="avatar">{m.role === "assistant" ? <Sparkles size={15}/> : "you"}</div>
            <div className="message-content">{m.content || (busy && i === messages.length - 1 ? <span className="typing"><i/><i/><i/></span> : "")}</div>
          </div>)}
          <div ref={bottomRef}/>
        </div>
        <div className="chat-composer-area">
          {error && <div className="error-message">{error}</div>}
          <div className="composer chat-composer">
            <textarea ref={inputRef} value={input} onChange={e => setInput(e.target.value)} onKeyDown={onKeyDown} placeholder="Message xav.ai..." rows={1}/>
            <button className="send-button" onClick={() => send()} disabled={!input.trim() || busy} aria-label="Send message"><ArrowUp size={18}/></button>
          </div>
          <p className="disclaimer">xav.ai can make mistakes. Check important information.</p>
        </div>
      </section>}
    </main>
    <footer className="footer"><span>© 2026 xav.ai</span><span>made with curiosity <b>✳</b></span><span className="footer-status"><span className="status-dot"/> {apiReady ? "AI ready" : "personal AI experiment"}</span></footer>
  </div>;
}