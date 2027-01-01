import { z } from "zod";
import { AFRICAN_COUNTRIES, isAfricanCountry } from "../constants/payment.ts";
// The labels are also store-rate zone keys. Terminal's Nigerian directory uses ISO codes.
export const stateCodes: Readonly<Record<string, string>> = {
  Abia: "AB",
  Adamawa: "AD",
  "Akwa Ibom": "AK",
  Anambra: "AN",
  Bauchi: "BA",
  Bayelsa: "BY",
  Benue: "BE",
  Borno: "BO",
  "Cross River": "CR",
  Delta: "DE",
  Ebonyi: "EB",
  Edo: "ED",
  Ekiti: "EK",
  Enugu: "EN",
  "FCT Abuja": "FC",
  Gombe: "GO",
  Imo: "IM",
  Jigawa: "JI",
  Kaduna: "KD",
  Kano: "KN",
  Katsina: "KT",
  Kebbi: "KE",
  Kogi: "KO",
  Kwara: "KW",
  Lagos: "LA",
  Nasarawa: "NA",
  Niger: "NI",
  Ogun: "OG",
  Ondo: "ON",
  Osun: "OS",
  Oyo: "OY",
  Plateau: "PL",
  Rivers: "RI",
  Sokoto: "SO",
  Taraba: "TA",
  Yobe: "YO",
  Zamfara: "ZA",
};
export const states = Object.keys(stateCodes);
export const countries = AFRICAN_COUNTRIES.map((code) => ({
  code,
  name: new Intl.DisplayNames(["en"], { type: "region" }).of(code) || code,
})).sort((a, b) => a.name.localeCompare(b.name, "en"));
const amount = z.number().int().min(0).max(5000000);
export const rateSchema = z
  .object({
    origin: z.string().trim().min(4).max(180),
    base: amount,
    perKm: amount,
    minimum: amount.default(2000),
    readyDays: z.number().int().min(1).max(90).default(3),
    customMin: z.number().int().min(1).max(90).default(5),
    customMax: z.number().int().min(1).max(90).default(7),
    rates: z
      .array(
        z.object({
          zone: z
            .string()
            .refine(
              (v) =>
                v === "NG" ||
                v === "Africa" ||
                states.includes(v) ||
                AFRICAN_COUNTRIES.includes(v),
            ),
          fee: amount,
          days: z.number().int().min(0).max(90),
        }),
      )
      .max(100),
    areas: z
      .array(
        z.object({
          area: z.string().trim().min(2).max(60),
          km: z.number().positive().max(250),
        }),
      )
      .max(150),
  })
  .refine(
    (r) =>
      r.customMin <= r.customMax &&
      r.areas.every((a) => normal(a.area).length >= 2) &&
      new Set(r.areas.map((a) => normal(a.area))).size === r.areas.length &&
      new Set(r.rates.map((a) => a.zone)).size === r.rates.length,
    "Check duplicate areas and the tailoring window.",
  );
export type Rates = z.infer<typeof rateSchema>;
export type Destination = {
  country: string;
  state: string;
  city: string;
  line1: string;
  postcode: string;
};
export type Quote = {
  atDispatch?: boolean;
  estimate?: number;
  service?: string;
  carrier?: string;
  transit?: string;
  tailored?: boolean;
  fee: number;
  method: string;
  calculation: string;
  days: number;
  readyDays: number;
  customMin: number;
  customMax: number;
};
// Initial planning estimates, editable in /admin. A zone is used only if no route is available.
export const defaults: Rates = {
  origin: "Ifako-Gbagada, Lagos, Nigeria",
  base: 1600,
  perKm: 200,
  minimum: 2000,
  readyDays: 3,
  customMin: 5,
  customMax: 7,
  areas: Object.entries({
    "Ifako Gbagada": 2,
    Gbagada: 3,
    Anthony: 5,
    Shomolu: 6,
    Somolu: 6,
    Bariga: 6,
    Ojota: 7,
    Maryland: 7,
    Yaba: 9,
    Surulere: 13,
    Ikeja: 12,
    "Lagos Island": 16,
    Ikoyi: 17,
    "Victoria Island": 19,
    Lekki: 24,
    "Lekki Phase 1": 24,
    "Lekki Phase One": 24,
    "Lekki Phase 2": 39,
    Ikate: 26,
    "Osapa London": 28,
    Agungi: 29,
    Chevron: 31,
    VGC: 33,
    Ajah: 35,
    Sangotedo: 43,
    Awoyaya: 51,
    "Ibeju Lekki": 67,
    Epe: 92,
    Badagry: 78,
    Festac: 27,
    Magodo: 13,
    Ogudu: 8,
    Agege: 19,
    Mushin: 12,
    Oshodi: 10,
    Isolo: 15,
    Ketu: 10,
    Apapa: 23,
    Ilupeju: 8,
    Alimosho: 27,
    "Iyana Ipaja": 24,
    "Abule Egba": 25,
    Ojo: 40,
    Ikorodu: 27,
  }).map(([area, km]) => ({ area, km })),
  rates: [],
};
export function validateDestination(d: Destination) {
  if (!isAfricanCountry(d.country))
    return "We currently deliver only within Africa.";
  if (d.country === "NG" && !states.includes(d.state))
    return "Select a Nigerian state.";
  if (!d.city.trim() || !d.line1.trim() || !d.state.trim())
    return "Enter the street, city and state for delivery.";
}
function normal(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export function distanceFare(r: Rates, km: number) {
  const billed = Math.ceil(km);
  const raw = r.base + billed * r.perKm;
  const fee = Math.max(raw, r.minimum);
  const cash = (n: number) => "₦" + n.toLocaleString("en-US");
  return {
    fee,
    calculation:
      cash(r.base) +
      " dispatch + " +
      billed +
      " km × " +
      cash(r.perKm) +
      (raw < fee ? " · minimum applies" : "") +
      " = " +
      cash(fee),
  };
}
export function calculateQuote(
  d: Destination,
  r: Rates,
  routeKm?: number,
): Quote | null {
  if (validateDestination(d)) return null;
  const schedule = {
    readyDays: r.readyDays,
    customMin: r.customMin,
    customMax: r.customMax,
  };
  if (d.country === "NG" && d.state === "Lagos") {
    // A street or expressway name can cross multiple zones. Match the selected locality only.
    const locality = normal(d.city);
    const match =
      r.areas.find((a) => normal(a.area) === locality) ??
      r.areas.find(
        (a) => normal(a.area) === locality.replace(/ lagos( state)?$/, ""),
      );
    if (
      routeKm !== undefined &&
      (!Number.isFinite(routeKm) || routeKm <= 0 || routeKm > 250)
    )
      return null;
    const km = routeKm ?? match?.km;
    if (km === undefined) return null;
    return {
      ...schedule,
      ...distanceFare(r, km),
      method:
        (routeKm !== undefined
          ? "Driving route"
          : match!.area + " area estimate") +
        " · " +
        Number(km.toFixed(2)) +
        " km",
      days: 0,
    };
  }
  const zone = d.country === "NG" ? d.state : d.country;
  const rate =
    r.rates.find((v) => v.zone === zone) ||
    r.rates.find((v) => v.zone === (d.country === "NG" ? "NG" : "Africa"));
  return rate
    ? {
        ...schedule,
        fee: rate.fee,
        method: rate.zone + " flat rate",
        calculation:
          "Fixed delivery charge · ₦" + rate.fee.toLocaleString("en-US"),
        days: rate.days,
      }
    : null;
}
