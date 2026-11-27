import { ImageResponse } from "next/og";

export const alt = "Kuroko's Global Guide · Street Rivals";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Image de partage (Discord, X…) : fond marine, titre, sous-titre. */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "linear-gradient(135deg,#12203c,#17418f)", color: "#fff" }}>
        <div style={{ fontSize: 40, fontWeight: 700, color: "#59d4ff", display: "flex" }}>KUROKO&apos;S BASKETBALL : STREET RIVALS</div>
        <div style={{ fontSize: 110, fontWeight: 900, lineHeight: 1.05, marginTop: 20, display: "flex" }}>Global Guide</div>
        <div style={{ fontSize: 38, marginTop: 36, color: "#b7c6e6", display: "flex" }}>Joueurs · Événements · Guides · Outils (version EU)</div>
        <div style={{ fontSize: 28, marginTop: 56, color: "#8da2cc", display: "flex" }}>Site de fans non officiel</div>
      </div>
    ),
    size,
  );
}
