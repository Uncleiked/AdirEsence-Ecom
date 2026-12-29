// Keep the original unit of the roll. A roll entered in yards must lose
// exactly 3 yd per standard cut, even after several separate payments.
// Metre records and pre-existing orders retain centimetre accounting.
export type Balance = {
  stockMeters?: number | null;
  stockYards?: number | null;
};
export const cutCm = (yards: number) => Math.round(yards * 91.44);
export const toYards = (cm: number) => Math.round((cm * 100) / 91.44) / 100;
export function inYards(m: Balance) {
  return (
    typeof m.stockYards === "number" &&
    m.stockYards >= 0 &&
    cutCm(m.stockYards) / 100 === m.stockMeters
  );
}
export function yardsLeft(m: Balance) {
  return inYards(m)
    ? m.stockYards!
    : toYards(Math.round((m.stockMeters ?? 0) * 100));
}
export function stockUnits(m: Balance) {
  const quantity = inYards(m) ? m.stockYards : m.stockMeters;
  if (
    typeof quantity !== "number" ||
    quantity < 0 ||
    !Number.isFinite(quantity) ||
    quantity > 110000 ||
    Math.abs(quantity * 100 - Math.round(quantity * 100)) > 1e-6
  )
    return 0;
  return Math.round(quantity * 100);
}
export function cutUnits(m: Balance, cm: number, yards?: number) {
  if (!inYards(m)) return cm;
  return Math.round((yards && cutCm(yards) === cm ? yards : toYards(cm)) * 100);
}
export function measuredStock(yards: number) {
  return { stockYards: yards, stockMeters: cutCm(yards) / 100 };
}
