import { ImageResponse } from "next/og";

export const alt = "Convertly — private file converter";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 90,
          background: "#f5f5f7",
          color: "#1d1d1f",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: 96,
            height: 96,
            borderRadius: 24,
            background: "#0071e3",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 56,
            fontWeight: 700,
          }}
        >
          C
        </div>
        <div style={{ fontSize: 88, fontWeight: 700, marginTop: 40, letterSpacing: -2 }}>Convertly</div>
        <div style={{ fontSize: 40, color: "#6e6e73", marginTop: 16 }}>
          Convert and compress files. Privately.
        </div>
        <div style={{ fontSize: 28, color: "#0071e3", marginTop: 40 }}>
          Free · Open source · Files never leave your device
        </div>
      </div>
    ),
    size,
  );
}
