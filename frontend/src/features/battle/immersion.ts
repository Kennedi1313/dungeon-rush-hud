export const defaults = { enabled: false, music: 22, air: 25, effects: 55, motion: true };
export type Preferences = typeof defaults;
export type Cue =
  | "gate"
  | "hit"
  | "heal"
  | "guard"
  | "boss"
  | "victory"
  | "defeat"
  | "fall"
  | "turn"
  | "potion"
  | "critical";
type Score = "explore" | "music" | "throne";
type Track = Cue | Score | "air";
const key = "dungeon-rush-immersion-v1";

export function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    const valid = (v: unknown, fallback: number) =>
      typeof v === "number" && v >= 0 && v <= 100 ? v : fallback;
    return {
      enabled: saved?.enabled === true,
      motion: saved?.motion !== false,
      music: valid(saved?.music, defaults.music),
      air: valid(saved?.air, defaults.air),
      effects: valid(saved?.effects, defaults.effects),
    };
  } catch {
    return defaults;
  }
}

let context: AudioContext | undefined;
let settings: Preferences | undefined;
const buffers = new Map<Track, Promise<AudioBuffer>>();
const playing = new Map<Track, { source: AudioBufferSourceNode; gain: GainNode }>();
let scene: Score | null = null;
export function preferences() {
  return (settings ??= readPreferences());
}
export function stop(track: Track) {
  const node = playing.get(track);
  if (node) {
    playing.delete(track);
    if (node.source.buffer) {
      const now = node.source.context.currentTime;
      node.gain.gain.cancelScheduledValues(now);
      node.gain.gain.setTargetAtTime(0, now, 0.025);
      node.source.stop(now + 0.14);
    }
  }
}
function volume(track: Track) {
  const prefs = preferences();
  const channel = track === "air" ? "air" : isScore(track) ? "music" : "effects";
  return prefs.enabled ? prefs[channel] / 100 : 0;
}
function isScore(track: Track): track is Score {
  return track === "music" || track === "explore" || track === "throne";
}
function ensureContext() {
  if (!context && window.AudioContext) {
    try {
      context = new AudioContext();
    } catch {
      return;
    }
  }
}
function play(track: Track, loop = false) {
  const ctx = context;
  if (!ctx || document.hidden || !volume(track) || playing.has(track)) return;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain();
  gain.gain.value = loop ? 0 : volume(track);
  source.connect(gain).connect(ctx.destination);
  source.loop = loop;
  playing.set(track, { source, gain });
  const cleanup = () => {
    if (playing.get(track)?.source === source) playing.delete(track);
  };
  source.onended = cleanup;
  let buffer = buffers.get(track);
  if (!buffer) {
    buffer = fetch((process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/audio/" + track + ".wav")
      .then((res) => res.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data));
    buffers.set(track, buffer);
  }
  buffer
    .then((data) => {
      if (playing.get(track)?.source !== source) return;
      source.buffer = data;
      if (loop) gain.gain.setTargetAtTime(volume(track), ctx.currentTime, 0.14);
      source.start();
    })
    .catch(() => {
      buffers.delete(track);
      cleanup();
    });
}
function refresh() {
  const active = preferences().enabled && !document.hidden;
  if (active) ensureContext();
  for (const [track, { gain }] of playing) {
    if (
      !active ||
      !volume(track) ||
      (!scene && track === "air") ||
      (isScore(track) && scene !== track)
    )
      stop(track);
    else gain.gain.setTargetAtTime(volume(track), context!.currentTime, 0.025);
  }
  if (!active || !scene) return;
  play("air", true);
  play(scene, true);
}
function unlock() {
  if (preferences().enabled && context?.state === "suspended")
    void context.resume().catch(() => {});
}
export function enterRoom(score: Score) {
  scene = score;
  document.documentElement.toggleAttribute("data-still", !preferences().motion);
  refresh();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
  return () => {
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
    scene = null;
    for (const track of playing.keys()) stop(track);
  };
}
export function changePreferences(next: Preferences) {
  settings = next;
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    /* Keep preferences for this session. */
  }
  document.documentElement.toggleAttribute("data-still", !next.motion);
  refresh();
  unlock();
}
export function cue(track: Cue) {
  if (!preferences().enabled || document.hidden) return;
  ensureContext();
  if (context?.state === "suspended") return;
  stop(track);
  play(track);
}
