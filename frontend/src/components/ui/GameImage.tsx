"use client";

import Image, { type ImageProps } from "next/image";
import { useEffect, useSyncExternalStore } from "react";

const origin = process.env.NEXT_PUBLIC_ART_ORIGIN ?? "";
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const versions: Record<string, string> = JSON.parse(process.env.NEXT_PUBLIC_ART_VERSIONS ?? "{}");
const failures = new Set<string>();
const pending = new Set<string>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function artUrl(src: string) {
  const path = (base && src.startsWith(base + "/") ? src.slice(base.length) : src).normalize("NFC");
  if (!versions[path]) return src;
  const prefix = origin && !failures.has(path) && failures.size < 3 ? origin : base;
  return prefix + path + "?v=" + versions[path];
}

// CSS backgrounds have no error event. The probe shares the browser's image request.
function monitor(url: string) {
  if (!origin || !url.startsWith(origin + "/") || pending.has(url)) return;
  pending.add(url);
  const probe = new window.Image();
  const finish = (failed: boolean) => {
    clearTimeout(timer);
    probe.onload = probe.onerror = null;
    pending.delete(url);
    if (failed) {
      failures.add(decodeURI(new URL(url).pathname));
      listeners.forEach((notify) => notify());
    }
  };
  const timer = setTimeout(() => finish(true), 6000);
  probe.onload = () => finish(false);
  probe.onerror = () => finish(true);
  probe.src = url;
}

const snapshot = () => failures.size;
const initial = () => 0;

export function useArt(src: string | null) {
  useSyncExternalStore(subscribe, snapshot, initial);
  const url = artUrl(src ?? "");
  useEffect(() => monitor(url), [url]);
  return url;
}

export default function GameImage({ src, alt, ...props }: ImageProps & { src: string }) {
  const url = useArt(src);
  return <Image {...props} src={url} alt={alt} />;
}

const scenes = [
  ["sala-de-tortura", ".tavern,.selection-screen,.cards-screen,.multiplayer-entry,.manual-page"],
  ["crypt-stone", ".battle-screen,.room-screen,.door-screen,.room-entry-screen"],
  ["dungeon-hall", ".arena-draft,.campaign-party"],
  ["sala-do-trono", '.finale:not([data-result="defeat"])'],
  ["calabouco", '.finale[data-result="defeat"]'],
];

function sceneUrl(name: string) {
  return artUrl((name === "sala-do-trono" ? "/assets/" : "/art/") + name + ".webp");
}

export function ArtScenes() {
  useSyncExternalStore(subscribe, snapshot, initial);
  useEffect(() => {
    if (!origin) return;
    const remaining = new Map(scenes.map(([name, selector]) => [name, selector]));
    const check = () => {
      for (const [name, selector] of remaining) {
        if (!document.querySelector(selector)) continue;
        monitor(sceneUrl(name));
        remaining.delete(name);
      }
      if (!remaining.size) observer.disconnect();
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body, { childList: true, subtree: true });
    check();
    return () => observer.disconnect();
  }, []);
  return <style>{":root{" + scenes.map(([name]) =>
    '--art-' + name + ':url("' + sceneUrl(name) + '")'
  ).join(";") + "}"}</style>;
}

export function preloadArt(paths: (string | null)[]) {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  if (!origin || connection?.saveData || connection?.effectiveType?.includes("2g")) return;
  for (const path of paths) {
    if (!path) continue;
    const image = new window.Image();
    image.fetchPriority = "low";
    image.src = artUrl(path);
  }
}
