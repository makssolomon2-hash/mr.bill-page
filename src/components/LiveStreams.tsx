"use client";

import Image from "next/image";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import gsap from "gsap";
import "./live-streams.css";

const filters = ["All", "Collabs", "Live Sets", "Remixes", "Singles", "Sound Design", "WIP"] as const;
type Filter = (typeof filters)[number];
type StreamEntry = ReturnType<typeof previewDetails>;

const demoDuration = 7 * 60 * 60;
const initialPosition = 6 * 60 * 60 + 4 * 60;

const playerIcons = {
  play: <path fill="currentColor" stroke="none" d="M7 4.5v15L19 12z" />,
  pause: <path fill="currentColor" stroke="none" d="M6 4h4v16H6zm8 0h4v16h-4z" />,
  volume: <><path fill="currentColor" stroke="none" d="M3 9v6h4l5 4V5L7 9z" /><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" /></>,
  muted: <><path fill="currentColor" stroke="none" d="M3 9v6h4l5 4V5L7 9z" /><path d="m16 9 5 6m0-6-5 6" /></>,
  settings: <><path d="m9.7 3.9.4-1.4h3.8l.4 1.4a7.8 7.8 0 0 1 1.6.7l1.3-.7 2.7 2.7-.7 1.3c.3.5.5 1 .7 1.6l1.4.4v3.8l-1.4.4a7.8 7.8 0 0 1-.7 1.6l.7 1.3-2.7 2.7-1.3-.7a7.8 7.8 0 0 1-1.6.7l-.4 1.4h-3.8l-.4-1.4a7.8 7.8 0 0 1-1.6-.7l-1.3.7-2.7-2.7.7-1.3a7.8 7.8 0 0 1-.7-1.6l-1.4-.4v-3.8l1.4-.4c.2-.6.4-1.1.7-1.6l-.7-1.3 2.7-2.7 1.3.7c.5-.3 1-.5 1.6-.7z" /><circle cx="12" cy="12" r="3" /></>,
  picture: <><rect x="3" y="5" width="18" height="14" rx="1.5" /><rect x="12" y="12" width="8" height="6" rx=".7" fill="#141414" /></>,
  fullscreen: <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />,
  shuffle: <><path d="M3.5 5.5H6c4.5 0 7 13 12 13h2.5M18 15.5l3 3-3 3M3.5 18.5H6c2.1 0 3.7-2.7 5-5M13 9c1.4-2 2.9-3.5 5-3.5h2.5M18 2.5l3 3-3 3" /></>,
  previous: <path fill="currentColor" stroke="none" d="M6 5h2v14H6zm12 1-9 6 9 6z" />,
  next: <path fill="currentColor" stroke="none" d="M16 5h2v14h-2zM6 6l9 6-9 6z" />,
  bookmark: <path d="M6 3.5h12v17l-6-4-6 4z" />,
  queue: <><path d="M10 6h11M10 12h11M10 18h11" /><path fill="currentColor" stroke="none" d="M3 5v8l6-4z" /></>,
  close: <path d="m5 5 14 14M19 5 5 19" />,
} satisfies Record<string, React.ReactNode>;

function PlayerIcon({ name }: { name: keyof typeof playerIcons }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{playerIcons[name]}</svg>;
}

function SkipButton({ seconds, onSkip }: { seconds: number; onSkip: (seconds: number) => void }) {
  return (
    <button type="button" className="mock-skip" aria-label={`Skip ${Math.abs(seconds)} seconds ${seconds < 0 ? "backward" : "forward"}`} title={`Skip ${Math.abs(seconds)} seconds ${seconds < 0 ? "backward" : "forward"}`} onClick={() => onSkip(seconds)}>
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <g transform={seconds > 0 ? "translate(32 0) scale(-1 1)" : undefined}><path d="M6 11a11 11 0 1 1-.7 8" /><path d="M3.5 5.5V12H10" /></g>
        <text x="16" y="20" textAnchor="middle" fill="currentColor" stroke="none">{Math.abs(seconds)}</text>
      </svg>
    </button>
  );
}

function formatTime(seconds: number) {
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const remainingSeconds = totalSeconds % 60;
  return `${hours}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function parseTime(value: string) {
  const match = value.trim().match(/^(?:(\d+):)?([0-5]?\d):([0-5]\d)$/);
  if (!match) return null;
  const seconds = Number(match[1] ?? 0) * 3600 + Number(match[2]) * 60 + Number(match[3]);
  return seconds <= demoDuration ? seconds : null;
}

type TimelineAction =
  | { type: "seek"; position: number }
  | { type: "skip"; seconds: number }
  | { type: "toggle" }
  | { type: "tick" };

function timelineReducer(state: { position: number; playing: boolean }, action: TimelineAction) {
  switch (action.type) {
    case "seek":
    case "skip": {
      const position = Math.max(0, Math.min(demoDuration, action.type === "seek" ? action.position : state.position + action.seconds));
      return { position, playing: state.playing && position < demoDuration };
    }
    case "toggle":
      return { position: state.position >= demoDuration ? 0 : state.position, playing: !state.playing };
    case "tick": {
      const position = Math.min(demoDuration, state.position + 1);
      return { position, playing: position < demoDuration };
    }
  }
}

function MockPlayer({ entry, header, details, onClose, onPrevious, onNext, hasPrevious, hasNext }: {
  entry: StreamEntry;
  header: React.ReactNode;
  details: React.ReactNode;
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
  hasPrevious: boolean;
  hasNext: boolean;
}) {
  const [{ position, playing }, dispatch] = useReducer(timelineReducer, { position: initialPosition, playing: false });
  const [fullscreen, setFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [timeInput, setTimeInput] = useState("");
  const [error, setError] = useState("");
  const [fullscreenError, setFullscreenError] = useState("");
  const [volume, setVolume] = useState(75);
  const [muted, setMuted] = useState(false);
  const [autoplay, setAutoplay] = useState(true);
  const [captions, setCaptions] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [shuffle, setShuffle] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [menu, setMenu] = useState<"jump" | "settings" | "picture" | "queue" | null>(null);
  const [menuOrigin, setMenuOrigin] = useState<"video" | "dock">("video");
  const stage = useRef<HTMLDivElement>(null);
  const timeline = useRef<HTMLInputElement>(null);
  const dockTimeline = useRef<HTMLInputElement>(null);
  const jumpInput = useRef<HTMLInputElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHideTimer = useCallback(() => {
    if (hideTimer.current !== null) clearTimeout(hideTimer.current);
    hideTimer.current = null;
  }, []);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    clearHideTimer();
    if (document.fullscreenElement === stage.current) {
      hideTimer.current = setTimeout(() => {
        if (!stage.current?.contains(document.activeElement) || !document.activeElement?.matches(":focus-visible")) {
          setControlsVisible(false);
        }
      }, 5000);
    }
  }, [clearHideTimer]);

  useEffect(() => {
    function onFullscreenChange() {
      setFullscreen(document.fullscreenElement === stage.current);
      showControls();
    }
    function onFullscreenTab(event: KeyboardEvent) {
      const player = stage.current;
      if (event.key !== "Tab" || !player || document.fullscreenElement !== player) return;
      const controls = Array.from(player.querySelectorAll<HTMLElement>("button:not(:disabled), input:not(:disabled)"))
        .filter((element) => element.getClientRects().length > 0);
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      const active = document.activeElement;
      if (player.classList.contains("controls-hidden") || !player.contains(active) ||
        (event.shiftKey && (active === first || active === player)) || (!event.shiftKey && active === last)) {
        event.preventDefault();
        showControls();
        (event.shiftKey ? last : first).focus();
      }
    }
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("keydown", onFullscreenTab, true);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("keydown", onFullscreenTab, true);
      clearHideTimer();
    };
  }, [clearHideTimer, showControls]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => dispatch({ type: "tick" }), 1000 / playbackRate);
    return () => clearInterval(timer);
  }, [playing, playbackRate]);

  useEffect(() => {
    if (menu === "jump") jumpInput.current?.focus();
  }, [menu]);

  async function toggleFullscreen() {
    setFullscreenError("");
    setMenu(null);
    try {
      if (document.fullscreenElement === stage.current) {
        await document.exitFullscreen();
      } else if (stage.current?.requestFullscreen) {
        await stage.current.requestFullscreen();
      } else {
        setFullscreenError("Fullscreen is not supported by this browser.");
      }
    } catch {
      setFullscreenError("Could not change fullscreen. Please check your browser settings.");
    }
  }

  function jumpToTime(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const seconds = parseTime(timeInput);
    if (seconds === null) {
      setError("Enter a whole-second time from 0:00:00 to 7:00:00, for example 1:23:45.");
      return;
    }
    dispatch({ type: "seek", position: seconds });
    setError("");
    setMenu(null);
    menuTrigger.current?.focus();
  }

  function toggleMenu(next: "jump" | "settings" | "picture" | "queue", trigger: HTMLButtonElement, origin: "video" | "dock" = "video") {
    menuTrigger.current = trigger;
    setError("");
    setMenu(menu === next && menuOrigin === origin ? null : next);
    setMenuOrigin(origin);
  }

  function closeMenu() {
    setMenu(null);
    menuTrigger.current?.focus();
  }

  function skip(seconds: number) {
    dispatch({ type: "skip", seconds });
  }

  function toggleMute() {
    if (muted || volume === 0) {
      if (volume === 0) setVolume(75);
      setMuted(false);
    } else {
      setMuted(true);
    }
  }

  const progressBackground = `repeating-linear-gradient(to right, transparent 0, transparent calc(9% - 1px), #182023 calc(9% - 1px), #182023 9%), linear-gradient(to right, #12d2d2 ${position / demoDuration * 100}%, #394448 ${position / demoDuration * 100}%)`;
  const menuContent = (
    <>
      {menu === "jump" && (
        <div className="mock-popover mock-jump-popover" id="mock-jump-panel">
          <form onSubmit={jumpToTime}>
            <div className="mock-jump-heading">
              <label htmlFor="mock-jump-time">Jump to a time</label>
              <button type="button" className="mock-popover-close" aria-label="Close jump to time" onClick={closeMenu}>×</button>
            </div>
            <div className="mock-jump-fields">
              <input ref={jumpInput} id="mock-jump-time" type="text" placeholder="H:MM:SS" value={timeInput} onChange={(event) => { setTimeInput(event.target.value); setError(""); }} aria-describedby={error ? "mock-time-error" : undefined} aria-invalid={Boolean(error)} />
              <button type="submit">Go</button>
            </div>
          </form>
          <p>← / → 10 sec &middot; Shift + ← / → 30 sec</p>
          {error && <p className="mock-error" id="mock-time-error" role="alert">{error}</p>}
        </div>
      )}
      {menu === "settings" && (
        <div className="mock-popover mock-settings-popover" id="mock-settings-panel">
          <strong>Playback speed</strong>
          <div className="mock-speed-options" role="group" aria-label="Simulated playback speed">
            {[0.5, 1, 1.5, 2].map((rate) => (
              <button type="button" key={rate} aria-pressed={playbackRate === rate} onClick={() => { setPlaybackRate(rate); closeMenu(); }}>{rate}×</button>
            ))}
          </div>
          <p>Changes the demo timeline only.</p>
        </div>
      )}
      {menu === "picture" && <div className="mock-popover mock-picture-popover" id="mock-picture-panel" role="status">Picture-in-picture requires a real video.</div>}
      {menu === "queue" && <div className="mock-popover mock-queue-popover" id="mock-queue-panel" role="status">There is no playback queue in this demo.</div>}
    </>
  );

  return (
    <>
      <div className="stream-window">
        {header}
        <div className="stream-dialog-body">
          <div
      className={`mock-player${fullscreen ? " is-fullscreen" : ""}${controlsVisible ? "" : " controls-hidden"}`}
      ref={stage}
      tabIndex={0}
      aria-label="Simulated video player"
      onPointerEnter={showControls}
      onPointerMove={showControls}
      onPointerDown={showControls}
      onPointerLeave={(event) => {
        const keyboardFocused = stage.current?.contains(document.activeElement) && document.activeElement?.matches(":focus-visible");
        if (fullscreen && event.pointerType === "mouse" && !keyboardFocused) {
          clearHideTimer();
          setControlsVisible(false);
        }
      }}
      onFocusCapture={showControls}
      onKeyDown={(event) => {
        if (event.key === "Escape" && menu) {
          event.preventDefault();
          event.stopPropagation();
          closeMenu();
          return;
        }
        if (event.key === "Escape" && document.fullscreenElement === stage.current) {
          event.preventDefault();
          event.stopPropagation();
          void toggleFullscreen();
          return;
        }
        const target = event.target;
        if (target instanceof HTMLInputElement && target !== timeline.current) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          dispatch({ type: "skip", seconds: (event.key === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 30 : 10) });
          showControls();
        } else if (event.key === " " && target === stage.current) {
          event.preventDefault();
          dispatch({ type: "toggle" });
          showControls();
        }
      }}
    >
      <Image className="mock-player-image" src={`/assets/livestrasms/${encodeURIComponent(entry.filename)}`} alt="" fill sizes="100vw" priority />
      <div className="mock-player-label"><span>PLAYER DEMO</span> Static image &middot; no video or audio</div>
      {captions && <div className="mock-caption">Caption preview &middot; no transcript available</div>}
      {menuOrigin === "video" && menuContent}
      <div className="mock-player-controls">
        <label className="mock-progress">
          <span className="sr-only">Demo timeline</span>
          <input
            ref={timeline}
            type="range"
            min="0"
            max={demoDuration}
            step="1"
            value={position}
            aria-valuetext={`${formatTime(position)} of ${formatTime(demoDuration)}`}
            onChange={(event) => dispatch({ type: "seek", position: Number(event.target.value) })}
            style={{ background: progressBackground }}
          />
        </label>
        <div className="mock-control-row">
          <div className="mock-primary-controls">
            <button type="button" className="mock-icon-button" aria-label={playing ? "Pause simulated playback" : "Play simulated timeline"} title={playing ? "Pause" : "Play"} onClick={() => dispatch({ type: "toggle" })}>
              <PlayerIcon name={playing ? "pause" : "play"} />
            </button>
            <button type="button" className="mock-icon-button" aria-label={muted || volume === 0 ? "Unmute demo volume" : "Mute demo volume"} title={muted || volume === 0 ? "Unmute (demo)" : "Mute (demo)"} onClick={toggleMute}>
              <PlayerIcon name={muted || volume === 0 ? "muted" : "volume"} />
            </button>
            <label className="mock-volume">
              <span className="sr-only">Demo volume</span>
              <input type="range" min="0" max="100" value={muted ? 0 : volume} onChange={(event) => { setVolume(Number(event.target.value)); setMuted(false); }} title="Demo volume (no audio)" style={{ background: `linear-gradient(to right, #fff ${muted ? 0 : volume}%, #72787b ${muted ? 0 : volume}%)` }} />
            </label>
          </div>
          <div className="mock-skip-group" role="group" aria-label="Skip controls">
            {[-30, -10, 10, 30].map((amount) => (
              <SkipButton key={amount} seconds={amount} onSkip={skip} />
            ))}
          </div>
          <button type="button" className="mock-time" aria-label={`Jump to time; current position ${formatTime(position)} of ${formatTime(demoDuration)}`} aria-expanded={menu === "jump"} aria-controls={menu === "jump" ? "mock-jump-panel" : undefined} title="Jump to time" onClick={(event) => toggleMenu("jump", event.currentTarget)}>
            {formatTime(position)} <span>/ {formatTime(demoDuration)}</span>
          </button>
          <div className="mock-secondary-controls">
            <button type="button" className="mock-icon-button" aria-label="Autoplay (demo only)" aria-pressed={autoplay} title="Autoplay (demo only; no next video)" onClick={() => setAutoplay(!autoplay)}>
              <span className="mock-autoplay" aria-hidden="true"><span><svg viewBox="0 0 12 12" fill="currentColor"><path d="M4 2.5v7l5-3.5z" /></svg></span></span>
            </button>
            <button type="button" className="mock-icon-button mock-cc" aria-label="Caption preview" aria-pressed={captions} title="Toggle caption preview" onClick={() => setCaptions(!captions)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="1.5" /><path d="M11 10a2.3 2.3 0 1 0 0 4M18 10a2.3 2.3 0 1 0 0 4" /></svg>
            </button>
            <button type="button" className="mock-icon-button" aria-label="Playback settings" aria-expanded={menu === "settings" && menuOrigin === "video"} aria-controls={menu === "settings" && menuOrigin === "video" ? "mock-settings-panel" : undefined} title="Settings" onClick={(event) => toggleMenu("settings", event.currentTarget)}>
              <PlayerIcon name="settings" />
            </button>
            <button type="button" className="mock-icon-button" aria-label="Picture-in-picture information" aria-expanded={menu === "picture" && menuOrigin === "video"} aria-controls={menu === "picture" && menuOrigin === "video" ? "mock-picture-panel" : undefined} title="Picture-in-picture" onClick={(event) => toggleMenu("picture", event.currentTarget)}>
              <PlayerIcon name="picture" />
            </button>
            <button type="button" className="mock-icon-button mock-fullscreen" aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"} title={fullscreen ? "Exit fullscreen" : "Enter fullscreen"} onClick={toggleFullscreen}>
              <PlayerIcon name="fullscreen" />
            </button>
          </div>
        </div>
        {fullscreenError && <p className="mock-error" role="alert">{fullscreenError}</p>}
      </div>
          </div>
          {details}
        </div>
      </div>
      <div className="mock-dock" role="region" aria-label="Bottom player" onKeyDown={(event) => {
        if (event.key === "Escape" && menu && menuOrigin === "dock") {
          event.preventDefault();
          event.stopPropagation();
          closeMenu();
          return;
        }
        if (event.target instanceof HTMLInputElement && event.target !== dockTimeline.current) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          skip((event.key === "ArrowLeft" ? -1 : 1) * (event.shiftKey ? 30 : 10));
        }
      }}>
        {menuOrigin === "dock" && menuContent}
        <label className="mock-dock-progress">
          <span className="sr-only">Bottom player timeline</span>
          <input ref={dockTimeline} type="range" min="0" max={demoDuration} step="1" value={position} aria-valuetext={`${formatTime(position)} of ${formatTime(demoDuration)}`} onChange={(event) => dispatch({ type: "seek", position: Number(event.target.value) })} style={{ background: progressBackground }} />
        </label>
        <div className="mock-dock-content">
          <div className="mock-dock-track">
            <span className="mock-dock-art"><Image src="/assets/app-icon.webp" alt="" width={24} height={24} /></span>
            <span className="mock-dock-track-text"><strong title={entry.title}>{entry.title}</strong><small>Livestream</small></span>
            <button type="button" className="mock-dock-icon mock-dock-bookmark" aria-label="Bookmark preview (demo only)" aria-pressed={bookmarked} title="Bookmark (demo only)" onClick={() => setBookmarked(!bookmarked)}><PlayerIcon name="bookmark" /></button>
          </div>
          <div className="mock-dock-transport">
            <button type="button" className="mock-dock-round" aria-label="Shuffle (demo only)" aria-pressed={shuffle} title="Shuffle (demo only)" onClick={() => setShuffle(!shuffle)}><PlayerIcon name="shuffle" /></button>
            <button type="button" className="mock-dock-round" aria-label="Previous stream preview in bottom player" title="Previous stream" disabled={!hasPrevious} onClick={onPrevious}><PlayerIcon name="previous" /></button>
            <div className="mock-dock-seek" role="group" aria-label="Skip backward">
              {[-30, -10].map((amount) => <SkipButton key={amount} seconds={amount} onSkip={skip} />)}
            </div>
            <button type="button" className="mock-dock-round mock-dock-play" aria-label={playing ? "Pause simulated playback in bottom player" : "Play simulated timeline in bottom player"} title={playing ? "Pause" : "Play"} onClick={() => dispatch({ type: "toggle" })}><PlayerIcon name={playing ? "pause" : "play"} /></button>
            <div className="mock-dock-seek" role="group" aria-label="Skip forward">
              {[10, 30].map((amount) => <SkipButton key={amount} seconds={amount} onSkip={skip} />)}
            </div>
            <button type="button" className="mock-dock-round" aria-label="Next stream preview in bottom player" title="Next stream" disabled={!hasNext} onClick={onNext}><PlayerIcon name="next" /></button>
            <span className="mock-dock-time">{formatTime(position)} / {formatTime(demoDuration)}</span>
          </div>
          <div className="mock-dock-actions">
            <button type="button" className="mock-dock-icon" aria-label="Bottom player settings" aria-expanded={menu === "settings" && menuOrigin === "dock"} aria-controls={menu === "settings" && menuOrigin === "dock" ? "mock-settings-panel" : undefined} title="Settings" onClick={(event) => toggleMenu("settings", event.currentTarget, "dock")}><PlayerIcon name="settings" /></button>
            <button type="button" className="mock-dock-icon" aria-label={muted || volume === 0 ? "Unmute bottom player volume" : "Mute bottom player volume"} title={muted || volume === 0 ? "Unmute (demo)" : "Mute (demo)"} onClick={toggleMute}><PlayerIcon name={muted || volume === 0 ? "muted" : "volume"} /></button>
            <label className="mock-volume mock-dock-volume">
              <span className="sr-only">Bottom player demo volume</span>
              <input type="range" min="0" max="100" value={muted ? 0 : volume} onChange={(event) => { setVolume(Number(event.target.value)); setMuted(false); }} title="Demo volume (no audio)" style={{ background: `linear-gradient(to right, #fff ${muted ? 0 : volume}%, #72787b ${muted ? 0 : volume}%)` }} />
            </label>
            <button type="button" className="mock-dock-icon" aria-label="Bottom player picture-in-picture information" aria-expanded={menu === "picture" && menuOrigin === "dock"} aria-controls={menu === "picture" && menuOrigin === "dock" ? "mock-picture-panel" : undefined} title="Picture-in-picture" onClick={(event) => toggleMenu("picture", event.currentTarget, "dock")}><PlayerIcon name="picture" /></button>
            <button type="button" className="mock-dock-icon" aria-label="Enter fullscreen from bottom player" title="Fullscreen" onClick={toggleFullscreen}><PlayerIcon name="fullscreen" /></button>
            <button type="button" className="mock-dock-icon" aria-label="Queue information" aria-expanded={menu === "queue" && menuOrigin === "dock"} aria-controls={menu === "queue" && menuOrigin === "dock" ? "mock-queue-panel" : undefined} title="Queue" onClick={(event) => toggleMenu("queue", event.currentTarget, "dock")}><PlayerIcon name="queue" /></button>
            <button type="button" className="mock-dock-icon" aria-label="Close player preview" title="Close player" onClick={onClose}><PlayerIcon name="close" /></button>
          </div>
        </div>
      </div>
    </>
  );
}

function StreamDialog({ entries, index, onSelect, onClose }: { entries: StreamEntry[]; index: number; onSelect: (entry: StreamEntry) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const navigationFocus = useRef<string | null>(null);
  const [tab, setTab] = useState<"Comments" | "Chapters" | "Transcript">("Comments");
  const [commentNotice, setCommentNotice] = useState(false);
  const entry = entries[index];

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      if (element.open) element.close();
    };
  }, []);

  useEffect(() => {
    if (!navigationFocus.current) return;
    const buttons = Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    const target = buttons.find((button) => button.getAttribute("aria-label") === navigationFocus.current && !button.disabled);
    (target ?? buttons.find((button) => button.getAttribute("aria-label") === "Close preview"))?.focus();
    navigationFocus.current = null;
  }, [index]);

  function selectEntry(nextEntry: StreamEntry) {
    const active = document.activeElement;
    navigationFocus.current = active instanceof HTMLButtonElement && dialog.current?.contains(active) ? active.getAttribute("aria-label") : null;
    onSelect(nextEntry);
  }

  function closeDialog() {
    dialog.current?.close();
    onClose();
  }

  return (
    <dialog className="stream-dialog" ref={dialog} onCancel={(event) => { event.preventDefault(); closeDialog(); }} onKeyDown={(event) => {
      if (event.key === "Escape" && !document.fullscreenElement) {
        event.preventDefault();
        event.stopPropagation();
        closeDialog();
      }
    }} aria-labelledby="stream-dialog-title">
      <MockPlayer
        key={entry.filename}
        entry={entry}
        onClose={closeDialog}
        onPrevious={() => selectEntry(entries[index - 1])}
        onNext={() => selectEntry(entries[index + 1])}
        hasPrevious={index > 0}
        hasNext={index < entries.length - 1}
        header={
          <div className="stream-dialog-header">
            <div className="stream-dialog-title">
              <h2 id="stream-dialog-title">{entry.title}</h2>
              <span>Livestream preview{entry.date ? ` · ${entry.date}` : ""}</span>
            </div>
            <div className="stream-dialog-actions">
              <span>{index + 1} / {entries.length}</span>
              <button type="button" aria-label="Previous stream preview" title="Previous stream" disabled={index === 0} onClick={() => selectEntry(entries[index - 1])}>‹</button>
              <button type="button" aria-label="Next stream preview" title="Next stream" disabled={index === entries.length - 1} onClick={() => selectEntry(entries[index + 1])}>›</button>
              <button type="button" aria-label="Close preview" title="Close preview" onClick={closeDialog}>×</button>
            </div>
          </div>
        }
        details={
          <aside className="stream-details" aria-label="Stream information">
            <div className="stream-detail-tabs" aria-label="Stream details">
              {(["Comments", "Chapters", "Transcript"] as const).map((item) => (
                <button type="button" key={item} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>
              ))}
            </div>
            <div className="stream-detail-content">
              {tab === "Comments" && commentNotice && <p role="status">Comments aren&apos;t available in this preview.</p>}
              {tab === "Chapters" && <><strong>Find your place faster</strong><p>Chapter markers could make long sessions easier to navigate. This demo doesn&apos;t include real chapters.</p></>}
              {tab === "Transcript" && <p>A searchable transcript could help find specific moments. No transcript is available in this preview.</p>}
            </div>
            {tab === "Comments" ? (
              <div className="stream-comment-footer">
                <span>No comments yet. <span className="sr-only">No real comments are loaded in this preview.</span><button type="button" onClick={() => setCommentNotice(true)}>Leave a comment</button></span>
                <button type="button" className="stream-comment-send" aria-label="Commenting is unavailable in this demo" title="Commenting is unavailable in this demo" onClick={() => setCommentNotice(true)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"><path d="m4 4 16 8-16 8 3-8zM7 12h8" /></svg>
                </button>
              </div>
            ) : <p className="stream-detail-footer">Interactive mockup &middot; No video is played</p>}
          </aside>
        }
      />
    </dialog>
  );
}

function previewDetails(filename: string, index: number) {
  const name = filename.replace(/\.jpg$/i, "")
    .replace(/%([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/%[0-9a-f]?(?=-\d+$|$)/i, "");
  const date = name.match(/^(\d{4}-\d{2}-\d{2}) - /)?.[1];
  const title = (date ? name.slice(13) : name).replace(/-/g, " ").trim();

  return {
    filename,
    title: /^mr(?:-\d+)?$/i.test(name) || !title ? `Stream preview ${index + 1}` : title,
    date,
  };
}

function matchesFilter(title: string, filter: Filter) {
  const name = title.toLowerCase();
  switch (filter) {
    case "All": return true;
    case "Collabs": return name.includes("&") || name.includes(",") || name.includes("collab");
    case "Live Sets": return name.includes("live set");
    case "Remixes": return name.includes("remix");
    case "Singles": return name.includes("single");
    case "Sound Design": return name.includes("sound design");
    case "WIP": return name.includes("wip");
  }
}

export default function LiveStreams({ previews }: { previews: string[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [selectedFilename, setSelectedFilename] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const entries = previews.map(previewDetails);
  const visible = entries.filter((entry) =>
    matchesFilter(entry.title, filter) &&
    `${entry.title} ${entry.date ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()),
  ).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const selectedIndex = visible.findIndex((entry) => entry.filename === selectedFilename);

  useEffect(() => {
    const container = grid.current;
    if (!container) return;
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      if (!("IntersectionObserver" in window)) return;
      const context = gsap.context(() => {}, container);
      const observer = new IntersectionObserver((items) => {
        const entering = items.filter((item) => item.isIntersecting).map((item) => item.target);
        entering.forEach((element) => observer.unobserve(element));
        if (entering.length) {
          context.add(() => {
            gsap.from(entering, {
              opacity: 0,
              y: 14,
              filter: "blur(3px)",
              duration: 0.55,
              stagger: { amount: Math.min(0.45, entering.length * 0.025) },
              ease: "power3.out",
              clearProps: "opacity,transform,filter",
            });
          });
        }
      }, { rootMargin: "0px 0px -3% 0px" });
      container.querySelectorAll(".stream-card").forEach((card) => observer.observe(card));
      return () => {
        observer.disconnect();
        context.revert();
      };
    });
    return () => motion.revert();
  }, [filter, query]);

  return (
    <main className="streams-page">
      <div className="streams-heading">
        <h1>Live Streams</h1>
        <label className="stream-search">
          <span className="sr-only">Search stream previews</span>
          <input type="search" placeholder={`Search ${previews.length} live streams...`} value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>
      <div className="stream-toolbar">
        <div className="stream-filters" aria-label="Filter previews by filename">
          {filters.map((item) => (
            <button type="button" key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>
              {item === "All" ? item : `#${item}`}
            </button>
          ))}
        </div>
        <p aria-live="polite">{visible.length} previews</p>
      </div>
      <p className="stream-note">Select a stream to explore the player mockup. Images and timeline are previews only; no video or audio plays. Filters use available filenames.</p>
      {visible.length ? (
        <div className="stream-grid" ref={grid}>
          {visible.map((entry) => (
            <article className="stream-card" key={entry.filename}>
              <button type="button" className="stream-card-trigger" aria-label={`Open player preview for ${entry.title}`} onClick={() => setSelectedFilename(entry.filename)}>
                <span className="stream-image">
                  <Image src={`/assets/livestrasms/${encodeURIComponent(entry.filename)}`} alt="" fill sizes="(max-width: 700px) 50vw, 160px" />
                  <span className="stream-card-play" aria-hidden="true">▶</span>
                </span>
                <span className="stream-card-title" title={entry.title}>{entry.title}</span>
                <span className="stream-card-date">{entry.date ? <time dateTime={entry.date}>{entry.date}</time> : "Archive preview"}</span>
              </button>
            </article>
          ))}
        </div>
      ) : <p className="stream-empty">No previews match your search or filter.</p>}
      {selectedIndex !== -1 && <StreamDialog entries={visible} index={selectedIndex} onSelect={(entry) => setSelectedFilename(entry.filename)} onClose={() => setSelectedFilename(null)} />}
    </main>
  );
}
