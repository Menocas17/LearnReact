import { ImageResponse } from "next/og";

export const alt = "LearnReact: de JavaScript a React avanzado, sin vacíos";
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
          padding: 96,
          background: "#fbfbfa",
          color: "#1c1c1a",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 96,
              height: 96,
              borderRadius: 22,
              background: "#3b5bdb",
              color: "#fff",
              fontSize: 44,
              fontWeight: 700,
            }}
          >
            {"</>"}
          </div>
          <div style={{ marginLeft: 32, fontSize: 84, fontWeight: 700 }}>LearnReact</div>
        </div>
        <div style={{ marginTop: 48, fontSize: 42, color: "#6b6b66", lineHeight: 1.3 }}>
          De los fundamentos de JavaScript a React avanzado, sin vacíos.
        </div>
        <div style={{ marginTop: 40, fontSize: 28, color: "#3b5bdb" }}>
          JavaScript · TypeScript · React · Next.js
        </div>
      </div>
    ),
    size,
  );
}
