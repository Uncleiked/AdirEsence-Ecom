"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Truck } from "lucide-react";
import {
  setCourierCheckout,
  saveShippingProfile,
  connectShippingUpdates,
} from "@/lib/actions/terminal";
import type { ShippingSettings } from "@/lib/commerce/terminal-rates";
import { CourierCitySelect } from "@/components/app/CourierCitySelect";
import { panel, field, primary } from "./Operations";
export function TerminalPanel({
  mode,
  ready,
  profile,
}: {
  mode: string;
  ready: boolean;
  profile: {
    rev: string;
    config: ShippingSettings;
    hook?: string;
    enabled?: boolean;
  } | null;
}) {
  const [pending, start] = useTransition();
  const [msg, tell] = useState("");
  const router = useRouter();
  const config = profile?.config;
  const [city, setCity] = useState(config?.sender.city ?? "");
  function send(form?: FormData | boolean) {
    tell("");
    start(async () => {
      try {
        const r =
          typeof form === "boolean"
            ? await setCourierCheckout(profile?.rev || "", form)
            : form
              ? await saveShippingProfile(form)
              : await connectShippingUpdates(profile?.rev || "");
        tell(r.message);
        if (r.ok) router.refresh();
      } catch {
        tell(
          "Check your connection and reload to see whether the change was saved.",
        );
      }
    });
  }
  return (
    <section className={panel + " min-w-0"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Truck size={22} />
          Terminal Africa
        </h2>
        <strong className="text-sm">
          {mode === "off"
            ? "Off · using store rates"
            : mode === "invalid"
              ? "Invalid mode"
              : mode === "sandbox"
                ? "Sandbox · test shipments"
                : "Live shipping"}
        </strong>
      </div>
      <p className="text-sm">
        Compare door pickup rates across supported routes. Staff confirm
        collection after packing. Orders containing tailored pieces ship
        together.
      </p>
      {!ready ? (
        <div className="text-sm border-l-2 border-amber-500 pl-3 space-y-1">
          <p>
            Set <code>TERMINAL_MODE</code> and <code>TERMINAL_SECRET_KEY</code>{" "}
            on the server. Pair sandbox with Paystack test, and live with
            Paystack live.
          </p>
          <a
            className="underline"
            href="https://dashboard.terminal.africa"
            target="_blank"
            rel="noreferrer"
          >
            Open Terminal Africa
          </a>
        </div>
      ) : (
        <>
          {profile ? (
            <p className="text-sm font-semibold">
              Package {config?.packaging} ·{" "}
              {profile.hook ? "Tracking connected" : "Tracking setup pending"}
            </p>
          ) : (
            <p className="text-sm">
              Save the pickup address and one measured parcel size before
              accepting orders.
            </p>
          )}
          <details open={!profile}>
            <summary className="cursor-pointer font-medium">
              Collection and packaging
            </summary>
            <form
              className="mt-4 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                send(new FormData(e.currentTarget));
              }}
            >
              <input type="hidden" name="rev" value={profile?.rev || ""} />
              <fieldset className="grid gap-3 sm:grid-cols-2 text-sm">
                <legend className="mb-2 font-medium">
                  Pickup in Lagos, Nigeria
                </legend>
                {(
                  [
                    "first_name",
                    "last_name",
                    "email",
                    "phone",
                    "line1",
                    "zip",
                  ] as const
                ).map((k, i) => (
                  <label key={k}>
                    {
                      [
                        "First name",
                        "Last name",
                        "Contact email",
                        "Phone with +234",
                        "Street, number and neighbourhood",
                        "6-digit postcode",
                      ][i]
                    }
                    <input
                      name={k}
                      className={field}
                      required
                      type={k === "email" ? "email" : "text"}
                      maxLength={k === "email" ? 254 : k === "line1" ? 180 : 70}
                      defaultValue={config?.sender[k] ?? ""}
                      placeholder={k === "phone" ? "+234…" : ""}
                    />
                  </label>
                ))}
                <div className="sm:col-span-2">
                  <label htmlFor="city">Pickup city</label>
                  <CourierCitySelect
                    state="Lagos"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    pickup
                  />
                </div>
              </fieldset>
              <fieldset className="grid gap-3 sm:grid-cols-2 text-sm">
                <legend className="mb-2 font-medium">Shipping parcel</legend>
                <label>
                  Package name
                  <input
                    name="name"
                    required
                    className={field}
                    defaultValue={config?.box.name ?? "Adire Essence mailer"}
                  />
                </label>
                <label>
                  Type
                  <select
                    className={field}
                    name="type"
                    defaultValue={config?.box.type ?? "soft-packaging"}
                  >
                    <option value="soft-packaging">Soft packaging</option>
                    <option value="box">Box</option>
                    <option value="envelope">Envelope</option>
                  </select>
                </label>
                {(["length", "width", "height", "weight"] as const).map(
                  (k, i) => (
                    <label key={k}>
                      {
                        [
                          "Length (cm)",
                          "Width (cm)",
                          "Height (cm)",
                          "Empty pack (kg)",
                        ][i]
                      }
                      <input
                        className={field}
                        name={k}
                        type="number"
                        min="0.001"
                        max={i === 3 ? 20 : 200}
                        step="0.001"
                        required
                        defaultValue={config?.box[k]}
                      />
                    </label>
                  ),
                )}
                <label>
                  Maximum contents (g)
                  <input
                    type="number"
                    name="maxGrams"
                    className={field}
                    min={1}
                    max={50000}
                    required
                    defaultValue={config?.maxGrams}
                  />
                </label>
              </fieldset>
              <p className="text-sm">
                Saving new dimensions registers packaging with Terminal. Set the
                unpacked weight on each product in Inventory. Oversized orders
                require confirmation.
              </p>
              <button className={primary} disabled={pending}>
                {pending ? "Saving…" : "Save collection profile"}
              </button>
            </form>
          </details>
          {profile && (
            <form
              className="space-y-3 border-t pt-4"
              onSubmit={(e) => {
                e.preventDefault();
                send(!profile.enabled);
              }}
            >
              <p className="font-medium">
                Checkout · {profile.enabled ? "Courier quotes" : "Store rates"}
              </p>
              <p className="text-sm">
                {profile.enabled
                  ? "Switching back uses your saved area and flat rates for new purchases. Existing shipments keep their tracking."
                  : "Add weights to all available items first. Once active, a missing courier rate or weight will pause payment."}
              </p>
              <label className="flex items-start gap-2 text-sm">
                <input required type="checkbox" className="mt-1" />
                {profile.enabled
                  ? "I’ve reviewed the store rates below."
                  : "I’ve checked the packaging and product weights."}
              </label>
              <button disabled={pending} className={primary}>
                {profile.enabled
                  ? "Use store rates"
                  : "Use courier rates at checkout"}
              </button>
            </form>
          )}
          {profile && !profile.hook && (
            <button
              className={primary}
              disabled={pending}
              onClick={() => send()}
            >
              Connect tracking webhook
            </button>
          )}
          <p className="text-sm">
            Use your public HTTPS address for{" "}
            <code className="break-all">/webhook/terminal</code>. Check existing
            webhooks before connecting.
          </p>
        </>
      )}
      <p role="status" className="text-sm font-medium">
        {msg}
      </p>
    </section>
  );
}
