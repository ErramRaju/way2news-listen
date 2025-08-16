import React from "react";

export default function NewsCard({
  article,
  isSpeaking,
  onPlay,
  onStop
}) {
  const { region, title, summary, body, language } = article;

  return (
    <div className="card" role="article" aria-label={`${region} — ${title}`}>
      <div className="badge" title={region}>
        <span className="dot" />
        <span>{region}</span>
        <span className="small">• {language}</span>
      </div>

      <div className="card-title">{title}</div>
      <div className="card-summary">{summary}</div>
      <div className="small" style={{opacity:.9}}>
        {body.slice(0, 140)}{body.length > 140 ? "…" : ""}
      </div>

      <div className="controls" aria-label="Controls">
        <button className="icon-btn" onClick={() => onPlay(article)} aria-label="Listen">
          <span className="icon">🔊</span> Listen
        </button>
        <button className="icon-btn" onClick={() => onStop()} aria-label="Stop">
          ⏹ Stop
        </button>
        {isSpeaking && <span className="small">Playing…</span>}
      </div>
    </div>
  );
}
