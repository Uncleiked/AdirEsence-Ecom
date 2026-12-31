"use client";

import { useSyncExternalStore, useState } from "react";

function preference() {
  if (
    navigator.doNotTrack === "1" ||
    ("globalPrivacyControl" in navigator &&
      navigator.globalPrivacyControl === true)
  )
    return "blocked";
  try {
    return localStorage.getItem("ae:no-analytics") === "1" ? "off" : "on";
  } catch {
    return "unavailable";
  }
}
function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener("ae:preference", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener("ae:preference", refresh);
  };
}

export function TrafficPreference() {
  const setting = useSyncExternalStore(subscribe, preference, () => null);
  const enabled = setting === "on";
  const [error, setError] = useState("");
  function change() {
    try {
      if (enabled) {
        localStorage.setItem("ae:no-analytics", "1");
        localStorage.removeItem("ae:daily");
      } else localStorage.removeItem("ae:no-analytics");
      window.dispatchEvent(new Event("ae:preference"));
      setError("");
    } catch {
      setError("This browser couldn’t save the preference.");
    }
  }
  return (
    <div className="mb-6">
      {(setting === "on" || setting === "off") && (
        <button
          className="sf-link font-semibold"
          type="button"
          onClick={change}
        >
          {enabled ? "Turn off visit counting" : "Turn on visit counting"}
        </button>
      )}
      <p role="status" className="mt-2 text-sm">
        {error ||
          (setting === "unavailable"
            ? "Visit counting is off because this browser blocks site storage."
            : setting === "blocked"
              ? "Your browser has turned off visit counting."
              : setting
                ? "Visit counting is " + setting + " on this browser."
                : "")}
      </p>
    </div>
  );
}
