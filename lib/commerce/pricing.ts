import { z } from "zod";
const money = z.number().int().min(0).max(100_000_000);
const yards = z.number().min(0.01).max(1000).multipleOf(0.01);
export const bundleSchema = z.object({
  bundleYards: yards,
  bundlePrice: money.positive(),
});
export const styleSchema = z.object({
  yards: yards.max(21.87),
  tailoring: money,
  packaging: money,
  profit: money,
});
export type Bundle = z.infer<typeof bundleSchema>;
export type Style = z.infer<typeof styleSchema>;
// Stock is held in centimetres. Price the exact yardage before rounding the final material cost.
export const cutCm = (yards: number) => Math.round(yards * 91.44);
export function customPrice(style: unknown, bundle: unknown, usageCm?: number) {
  const s = styleSchema.safeParse(style),
    b = bundleSchema.safeParse(bundle);
  if (
    !s.success ||
    !b.success ||
    (usageCm !== undefined && cutCm(s.data.yards) !== usageCm)
  )
    return null;
  const { yards, tailoring, packaging, profit } = s.data;
  const cost = Math.round(
    (b.data.bundlePrice * Math.round(yards * 100)) /
      Math.round(b.data.bundleYards * 100),
  );
  const total = cost + tailoring + packaging + profit;
  return cost > 0 && total <= 100_000_000 ? total : null;
}
