// Minimal TTS helper using the Web Speech API.
// Handles: voice selection by language, rate control, play/pause/stop,
// and a queue for podcast mode.

export class Talker {
  constructor({ onStart, onEnd, onError } = {}) {
    this.synth = window.speechSynthesis;
    this.voices = [];
    this.queue = [];
    this.currentUtterance = null;
    this.rate = 1.0;
    this.onStart = onStart || (() => {});
    this.onEnd = onEnd || (() => {});
    this.onError = onError || ((e) => console.error(e));

    if (!this.synth) throw new Error("Speech Synthesis not supported in this browser.");

    // Voices may load asynchronously
    this._loadVoices();
    if (typeof speechSynthesis !== "undefined" && speechSynthesis.onvoiceschanged !== undefined) {
      speechSynthesis.onvoiceschanged = () => this._loadVoices();
    }
  }

  _loadVoices() {
    this.voices = this.synth.getVoices() || [];
  }

  setRate(r) {
    this.rate = Math.min(2, Math.max(0.5, r || 1.0));
  }

  getVoicesFor(lang) {
    if (!lang) return this.voices;
    const prefix = lang.split("-")[0];
    return this.voices.filter(v =>
      (v.lang || "").toLowerCase().startsWith(lang.toLowerCase()) ||
      (v.lang || "").toLowerCase().startsWith(prefix.toLowerCase())
    );
  }

  speakText({ text, lang }) {
    if (!text || !text.trim()) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang || "en-IN";
    const candidates = this.getVoicesFor(u.lang);
    if (candidates.length) u.voice = candidates[0];
    u.rate = this.rate;
    u.onstart = () => this.onStart();
    u.onend = () => this.onEnd();
    u.onerror = (e) => this.onError(e);

    this.currentUtterance = u;
    this.synth.speak(u);
  }

  pause() { if (this.synth.speaking && !this.synth.paused) this.synth.pause(); }
  resume() { if (this.synth.paused) this.synth.resume(); }
  stop() {
    this.queue = [];
    if (this.synth.speaking || this.synth.paused) this.synth.cancel();
    this.currentUtterance = null;
  }

  // Podcast queue: [{ text, lang, id }]
  playQueue(items = []) {
    this.stop();
    this.queue = items.slice();
    const next = () => {
      if (this.queue.length === 0) return;
      const item = this.queue.shift();
      const u = new SpeechSynthesisUtterance(item.text);
      u.lang = item.lang || "en-IN";
      const candidates = this.getVoicesFor(u.lang);
      if (candidates.length) u.voice = candidates[0];
      u.rate = this.rate;
      u.onstart = () => this.onStart(item);
      u.onend = () => next();
      u.onerror = (e) => { this.onError(e); next(); };
      this.currentUtterance = u;
      this.synth.speak(u);
    };
    next();
  }
}
