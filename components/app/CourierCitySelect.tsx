"use client";

import { useEffect, useState, type ChangeEventHandler } from "react";

export function CourierCitySelect({
  state,
  value,
  onChange,
  pickup = false,
}: {
  state: string;
  value: string;
  onChange: ChangeEventHandler<HTMLSelectElement>;
  pickup?: boolean;
}) {
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<{
    state: string;
    attempt: number;
    cities?: string[];
    error?: string;
  }>();
  useEffect(() => {
    if (!state) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 18000);
    let active = true;
    async function load() {
      try {
        const response = await fetch(
          "/api/delivery/cities?state=" + encodeURIComponent(state),
          {
            signal: controller.signal,
          },
        );
        if (!response.ok) {
          if (active)
            setResult({
              state,
              attempt: retry,
              error:
                response.status === 401
                  ? "Sign in again to load delivery cities."
                  : response.status === 429
                    ? "Wait a minute, then reload the city list."
                    : "The courier city list is unavailable.",
            });
          return;
        }
        const cities: string[] = await response.json();
        if (active) setResult({ state, attempt: retry, cities });
      } catch {
        if (active)
          setResult({
            state,
            attempt: retry,
            error: "Couldn’t load cities. Check your connection.",
          });
      } finally {
        clearTimeout(timeout);
      }
    }
    void load();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [state, retry]);

  const current =
    result?.state === state && result.attempt === retry ? result : undefined;
  const cities = current?.cities;
  const unlisted = cities && value && !cities.includes(value);
  return (
    <>
      <select
        id="city"
        name="city"
        required
        autoComplete={pickup ? "off" : "address-level2"}
        value={cities?.includes(value) ? value : ""}
        onChange={onChange}
        disabled={!cities}
        aria-busy={!!state && !current}
        aria-describedby="courier-city-help"
        className="block h-10 w-full min-w-0 rounded-lg border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-70"
      >
        <option value="">
          {!state
            ? "Select a state first"
            : !current
              ? "Loading cities…"
              : cities
                ? "Select city"
                : "Cities unavailable"}
        </option>
        {cities?.map((city) => (
          <option key={city} value={city}>
            {city}
          </option>
        ))}
      </select>
      <div
        id="courier-city-help"
        aria-live="polite"
        className="mt-1.5 text-xs leading-relaxed"
      >
        {current?.error ? (
          <>
            {current.error}{" "}
            <button
              type="button"
              className="font-medium underline underline-offset-2"
              onClick={() => setRetry((n) => n + 1)}
            >
              Retry city list
            </button>
          </>
        ) : unlisted ? (
          <span>
            The saved city “{value}” isn’t listed. Choose the correct city and
            include the neighbourhood in the street address.
          </span>
        ) : state === "Lagos" ? (
          <>
            For Ifako-Gbagada, select <strong>Gbagada</strong>. Include the
            neighbourhood in the street address.
          </>
        ) : state ? (
          "Include the neighbourhood in the street address."
        ) : null}
      </div>
    </>
  );
}
