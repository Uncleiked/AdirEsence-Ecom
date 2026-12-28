"use client";
import { useEffect, useRef, useState } from "react";
import { sendRiderUpdate } from "@/lib/actions/rider";
import { panel, field, primary } from "@/components/admin/Operations";
export function Rider() {
  const [message, report] = useState("");
  const [busy, setBusy] = useState(false);
  const [sharing, setSharing] = useState(false);
  const watch = useRef<number | undefined>(undefined);
  const last = useRef(0);
  const token = useRef("");
  const active = useRef(false);
  function clear() {
    if (watch.current !== undefined)
      navigator.geolocation.clearWatch(watch.current);
    watch.current = undefined;
  }
  useEffect(() => {
    token.current = window.location.hash.slice(1);
    if (!token.current) report("Open the private link sent by dispatch.");
    return clear;
  }, []);
  async function send(data: unknown) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    try {
      const result = await sendRiderUpdate(token.current, data);
      report(result.message);
      if (!result.ok) {
        clear();
        setSharing(false);
      }
    } catch {
      report("Update failed. Check your connection and try again.");
    } finally {
      active.current = false;
      setBusy(false);
    }
  }
  function share() {
    if (!navigator.geolocation || !token.current)
      return report("Use the private link on a phone with location enabled.");
    last.current = 0;
    setSharing(true);
    report("Waiting for GPS…");
    watch.current = navigator.geolocation.watchPosition(
      ({ coords: c, timestamp }) => {
        if (
          watch.current === undefined ||
          Date.now() - last.current < 15000 ||
          Date.now() - timestamp > 60000
        )
          return;
        if (c.accuracy > 150)
          return report("Waiting for a more precise signal.");
        last.current = Date.now();
        void send({
          mode: "gps",
          lat: c.latitude,
          lng: c.longitude,
          accuracy: c.accuracy,
        });
      },
      () => {
        clear();
        setSharing(false);
        report("GPS unavailable. Send a manual update.");
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 25000 },
    );
  }
  return (
    <main className="max-w-md mx-auto p-5 py-14 space-y-6 text-sm">
      <header>
        <p className="font-bold tracking-widest uppercase text-emerald-700">
          Adire Essence
        </p>
        <h1 className="text-3xl font-semibold mt-2">Delivery updates</h1>
        <p className="mt-2">
          Only update when safely parked. The customer and store can see your
          updates.
        </p>
      </header>
      <form
        className={panel}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void send({
            mode: "manual",
            minutes: Number(form.get("minutes")),
            nearby: form.has("nearby"),
          });
        }}
      >
        <label className="block font-medium">
          Minutes until arrival
          <input
            className={field + " mt-1"}
            type="number"
            min={1}
            max={360}
            required
            name="minutes"
          />
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="nearby" />
          I’m near the destination
        </label>
        <button className={primary + " w-full"} disabled={busy || sharing}>
          Send arrival time
        </button>
      </form>
      <section className={panel}>
        <h2 className="font-semibold text-lg">Share approximate distance</h2>
        <p>
          Optional. Keep this page open. We use your GPS to calculate the
          distance to the drop-off and store only the latest rounded distance.
          Stops when you close the page.
        </p>
        <button
          disabled={busy}
          className="w-full rounded-lg border font-semibold p-3"
          onClick={() => {
            if (sharing) {
              clear();
              setSharing(false);
              void send({ mode: "stop" });
            } else share();
          }}
        >
          {sharing ? "Stop sharing" : "Start sharing distance"}
        </button>
      </section>
      <p role="status" className="text-center font-medium">
        {message}
      </p>
    </main>
  );
}
