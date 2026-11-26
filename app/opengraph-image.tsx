import { ImageResponse } from "next/og";
export const alt = "AdirEssence — wear your culture";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "70px",
        background: "#18583d",
        color: "#fafbf8",
      }}
    >
      <div style={{ display: "flex", fontSize: 38, fontWeight: 800 }}>
        AdirEssence
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 106,
          lineHeight: 1.05,
          letterSpacing: "-5px",
          maxWidth: 850,
        }}
      >
        Wear your culture.
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 25,
        }}
      >
        <span>Heritage patterns. Everyday expression.</span>
        <span style={{ color: "#f2723f" }}>adiressence.store</span>
      </div>
    </div>,
    size,
  );
}
