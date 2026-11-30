"use client";

import {
  createContext,
  useContext,
  useCallback,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Pause, Play } from "lucide-react";

const storageKey = "adir-motion-preference";
const changeEvent = "adir-motion-change";
type Preference = "system" | "on" | "off";
let memoryPreference: Preference | null = null;
const MotionContext = createContext({
  enabled: true,
  reduced: false,
  toggle: () => {},
});

function subscribePreference(callback: () => void) {
  const storageChanged = () => {
    memoryPreference = null;
    callback();
  };
  window.addEventListener("storage", storageChanged);
  window.addEventListener(changeEvent, callback);
  return () => {
    window.removeEventListener("storage", storageChanged);
    window.removeEventListener(changeEvent, callback);
  };
}
function getPreference(): Preference {
  if (memoryPreference) return memoryPreference;
  try {
    const value = localStorage.getItem(storageKey);
    return value === "on" || value === "off" ? value : "system";
  } catch {
    return "system";
  }
}
function subscribeSystem(callback: () => void) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const preference = useSyncExternalStore(
    subscribePreference,
    getPreference,
    () => "system",
  );
  const systemReduced = useSyncExternalStore(
    subscribeSystem,
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
  const enabled =
    preference === "on" || (preference === "system" && !systemReduced);
  const toggle = useCallback(() => {
    const next = enabled ? "off" : "on";
    memoryPreference = next;
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      /* Private browsers can disallow storage. */
    }
    window.dispatchEvent(new Event(changeEvent));
  }, [enabled]);
  return (
    <MotionContext.Provider value={{ enabled, reduced: !enabled, toggle }}>
      {children}
    </MotionContext.Provider>
  );
}

export function useStorefrontMotion() {
  return useContext(MotionContext);
}

export function MotionToggle({ compact = false }: { compact?: boolean }) {
  const { enabled, toggle } = useStorefrontMotion();
  return (
    <button
      type="button"
      className={
        compact
          ? "sf-icon-button sf-nav-hide-mobile"
          : "sf-link sf-motion-toggle"
      }
      onClick={toggle}
      aria-label={enabled ? "Pause site animations" : "Play site animations"}
      aria-pressed={!enabled}
    >
      {enabled ? (
        <Pause size={18} aria-hidden="true" />
      ) : (
        <Play size={18} aria-hidden="true" />
      )}
      {!compact && (
        <span>{enabled ? "Pause animations" : "Play animations"}</span>
      )}
    </button>
  );
}
