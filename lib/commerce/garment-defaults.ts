// Suggestions for unlinked catalogue photographs only. Never resolve a stock
// reference, colour, or price from these names.
export function suggestedPattern(name?: string | null) {
  const label = name || "";
  if (
    /orchid|violet|plum|bloom|flar[e]|ruffle|palm|festival|lagoon/i.test(label)
  )
    return "Festival ripple";
  if (/kaftan|lattice|starfall|embroidered/i.test(label)) return "Star lattice";
  if (/sunburst|sunrise|citrus/i.test(label)) return "Sunburst lines";
  if (/stripe|geometry|line|crosscurrent/i.test(label)) return "Chevron weave";
  if (/bow|trellis|pocket dress/i.test(label)) return "Fine trellis";
  if (/cloud|golden|ember|ochre/i.test(label)) return "Golden cloud";
  return "Stone resist";
}
