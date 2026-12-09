"use client";
import { useEffect, useRef, useState } from "react";

// Speak instead of typing. Uses the phone's own speech recognition (Chrome on Android, Safari on iPhone).
const LANGS = [
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिंदी" },
  { code: "kn-IN", label: "ಕನ್ನಡ" },
  { code: "te-IN", label: "తెలుగు" },
  { code: "ta-IN", label: "தமிழ்" },
];

function getRecognizer(): any {
  if (typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

export function useLang() {
  const [lang, setLangState] = useState("en-IN");
  useEffect(() => {
    try { const v = localStorage.getItem("pe-voice-lang"); if (v) setLangState(v); } catch {}
  }, []);
  const setLang = (v: string) => { setLangState(v); try { localStorage.setItem("pe-voice-lang", v); } catch {} };
  return [lang, setLang] as const;
}

export function VoiceField({
  id, label, value, onChange, placeholder, rows = 3, hint,
}: { id: string; label: string; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; hint?: string }) {
  const [lang, setLang] = useLang();
  const [on, setOn] = useState(false);
  const [interim, setInterim] = useState("");
  const [msg, setMsg] = useState("");
  const [supported, setSupported] = useState(true);
  const rec = useRef<any>(null);
  const want = useRef(false);
  const base = useRef(value);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => { setSupported(!!getRecognizer()); }, []);
  useEffect(() => () => { want.current = false; rec.current?.stop(); }, []);

  function start() {
    const R = getRecognizer();
    if (!R) return;
    setMsg("");
    const r = new R();
    r.lang = lang;
    r.continuous = true;
    r.interimResults = true;
    base.current = valueRef.current;
    r.onresult = (e: any) => {
      let fin = "", tmp = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) fin += t; else tmp += t;
      }
      if (fin) {
        const cur = base.current.trim();
        const next = (cur ? cur + (/[.!?।]$/.test(cur) ? " " : ". ") : "") + fin.trim().replace(/^./, (c: string) => c.toUpperCase());
        base.current = next;
        onChange(next);
      }
      setInterim(tmp);
    };
    r.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { setMsg("Allow the microphone for this site in the browser settings, then try again."); want.current = false; }
      else if (e.error === "network") { setMsg("Voice typing needs internet. Type instead, or try again."); want.current = false; }
    };
    r.onend = () => {
      setInterim("");
      // phones stop listening after a pause; keep going until the person taps Stop
      if (want.current) { try { r.start(); return; } catch {} }
      setOn(false);
    };
    rec.current = r;
    want.current = true;
    try { r.start(); setOn(true); } catch { setMsg("Could not start the microphone."); }
  }

  function stop() {
    want.current = false;
    rec.current?.stop();
    setOn(false);
  }

  return (
    <div className="vf">
      <label htmlFor={id} className="vf-label">{label}</label>
      <div className={"vf-box" + (on ? " live" : "")}>
        <textarea id={id} rows={rows} value={value + (interim ? (value ? " " : "") + interim : "")} onChange={(e) => { if (!on) onChange(e.target.value); }} placeholder={placeholder} readOnly={on} />
        {supported ? (
          <div className="vf-bar">
            <button type="button" className={"mic" + (on ? " on" : "")} onClick={on ? stop : start} aria-pressed={on}>
              <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3" fill="currentColor" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
              {on ? "Stop" : "Speak"}
            </button>
            {on ? <span className="vf-live" aria-live="polite">Listening… speak normally</span> : (
              <select aria-label="Language you will speak" value={lang} onChange={(e) => setLang(e.target.value)} className="vf-lang">
                {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
              </select>
            )}
          </div>
        ) : null}
      </div>
      {msg && <p className="small" style={{ color: "var(--high)" }}>{msg}</p>}
      {hint && <p className="small muted">{hint}</p>}
    </div>
  );
}
