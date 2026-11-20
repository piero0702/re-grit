import { ImageResponse } from "next/og";

/** App icon: indigo tile with a check-in-ring mark. */
export function iconImage(size: number) {
  const ring = Math.round(size * 0.56);
  const stroke = Math.max(4, Math.round(size * 0.07));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #6366f1 0%, #4338ca 100%)",
        }}
      >
        <div
          style={{
            width: ring,
            height: ring,
            borderRadius: ring,
            border: `${stroke}px solid rgba(255,255,255,0.95)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* check mark drawn with borders (no font glyph needed) */}
          <div
            style={{
              width: Math.round(ring * 0.28),
              height: Math.round(ring * 0.5),
              borderRight: `${stroke}px solid white`,
              borderBottom: `${stroke}px solid white`,
              transform: "rotate(45deg) translate(-8%, -8%)",
            }}
          />
        </div>
      </div>
    ),
    { width: size, height: size },
  );
}
