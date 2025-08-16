import React, { useEffect, useMemo, useRef, useState } from "react";
import { NEWS } from "./data/news";
import { Talker } from "./lib/tts";
import NewsCard from "./components/NewsCard";

export default function App() {
  const [languageFilter, setLanguageFilter] = useState("all");
  const [rate, setRate] = useState(1.0);
  const [search, setSearch] = useState("");
  const [isPodcast, setIsPodcast] = useState(false);
  const [speakingId, setSpeakingId] = useState(null);
  const talkerRef = useRef(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    try {
      talkerRef.current = new Talker({
        onStart: (item) => {
          if (item && item.id) setSpeakingId(item.id);
        },
        onEnd: () => setSpeakingId(null),
        onError: () => setSpeakingId(null)
      });
    } catch {
      setSupported(false);
    }
  }, []);

  useEffect(() => {
    if (!talkerRef.current) return;
    talkerRef.current.setRate(rate);
  }, [rate]);

  const languages = useMemo(() => {
    const set = new Set(NEWS.map(n => n.language));
    return ["all", ...Array.from(set)];
  }, []);

  const list = useMemo(() => {
    return NEWS.filter(n => {
      const passLang = languageFilter === "all" || n.language === languageFilter;
      const q = search.trim().toLowerCase();
      const passQ = !q || [n.title, n.summary, n.body, n.region].some(x => x.toLowerCase().includes(q));
      return passLang && passQ;
    });
  }, [languageFilter, search]);

  const handlePlay = (article) => {
    if (!supported) return;
    // Prefer full body; fallback to summary+title
    const text = article.body?.trim()
      ? `${article.title}. ${article.body}`
      : `${article.title}. ${article.summary}`;
    if (isPodcast) {
      const items = list.map(n => ({
        id: n.id,
        lang: n.language,
        text: (n.body?.trim()
          ? `${n.title}. ${n.body}`
          : `${n.title}. ${n.summary}`)
      }));
      talkerRef.current.playQueue(items);
    } else {
      talkerRef.current.speakText({ text, lang: article.language });
    }
    setSpeakingId(article.id);
  };

  const handleStop = () => {
    if (!supported) return;
    talkerRef.current.stop();
    setSpeakingId(null);
  };

  const handlePauseResume = () => {
    if (!supported) return;
    const s = window.speechSynthesis;
    if (s.paused) s.resume();
    else if (s.speaking) s.pause();
  };

  return (
    <div className="container">
      <header className="header" role="banner">
        <div>
          <div className="title">Way2News — Listen</div>
          <div className="subtitle">Short local news with a Speaker button for natural listening.</div>
        </div>

        <div className="toolbar" role="group" aria-label="Filters">
          <select
            className="select"
            value={languageFilter}
            onChange={e => setLanguageFilter(e.target.value)}
            aria-label="Filter by language"
          >
            {languages.map(l => <option key={l} value={l}>{l}</option>)}
          </select>

          <input
            className="input"
            placeholder="Search news…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            aria-label="Search"
          />

          <label className="pill" title="Voice Speed">
            <span style={{marginRight:8}}>Speed</span>
            <input
              type="range" min="0.6" max="1.6" step="0.1"
              value={rate} onChange={e => setRate(parseFloat(e.target.value))}
              aria-label="Speech rate"
            />
            <span style={{marginLeft:8}}>{rate.toFixed(1)}x</span>
          </label>

          <button className="btn" onClick={() => setIsPodcast(v => !v)} aria-pressed={isPodcast}>
            {isPodcast ? "Podcast: ON" : "Podcast: OFF"}
          </button>

          <button className="btn" onClick={handlePauseResume}>
            Pause/Resume
          </button>

          <button className="btn" onClick={handleStop}>
            Stop All
          </button>
        </div>
      </header>

      {!supported && (
        <div className="card" role="alert" style={{borderColor: "#5d2530"}}>
          <div style={{color:"#ffb3b3", fontWeight:700}}>Speech not supported</div>
          <div className="small">Try Chrome or Edge on desktop/mobile Android.</div>
        </div>
      )}

      <main className="grid" role="main">
        {list.map(article => (
          <NewsCard
            key={article.id}
            article={article}
            isSpeaking={speakingId === article.id}
            onPlay={handlePlay}
            onStop={handleStop}
          />
        ))}
      </main>

      <footer className="footer" role="contentinfo">
        <span className="pill">Tip: Press <kbd>Space</kbd> to pause/resume; <kbd>S</kbd> to stop.</span>
        <a className="link" href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API" target="_blank" rel="noreferrer">Web Speech API</a>
      </footer>

      <Hotkeys onPauseResume={handlePauseResume} onStop={handleStop} />
    </div>
  );
}

function Hotkeys({ onPauseResume, onStop }) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === "Space") { e.preventDefault(); onPauseResume(); }
      if (e.key.toLowerCase() === "s") { onStop(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onPauseResume, onStop]);

  return null;
}
