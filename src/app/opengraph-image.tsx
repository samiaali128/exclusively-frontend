import { ImageResponse } from "next/og";
import { getSiteSettings } from "@/lib/settings/queries";

export const alt = "Exclusively Taxidermy";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default social sharing image (product pages use their own photos). */
export default async function OpengraphImage() {
  const settings = await getSiteSettings();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#1c1a17",
          color: "#f7f4ee",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 8, textTransform: "uppercase", color: "#c9a86b" }}>
          Fine taxidermy & natural history
        </div>
        <div style={{ fontSize: 96, marginTop: 24, fontFamily: "serif" }}>{settings.siteName}</div>
        <div style={{ fontSize: 36, marginTop: 24, color: "rgba(247,244,238,0.7)" }}>{settings.tagline}</div>
      </div>
    ),
    size,
  );
}
