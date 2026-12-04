import { ImageResponse } from "next/og";
import { MARK_BLOCKS, MARK_RADIUS, MARK_VIEWBOX } from "@/components/logo";

// Home-screen icon for iOS: the block mark (with its soft gradient and shadow) on white. iOS rounds the corners itself.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const SCALE = 2.1;

export default function AppleIcon() {
  const left = (size.width - MARK_VIEWBOX.width * SCALE) / 2;
  const top = (size.height - MARK_VIEWBOX.height * SCALE) / 2;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#ffffff" }}>
        {MARK_BLOCKS.map((block) => (
          <div
            key={block.fill}
            style={{
              position: "absolute",
              left: left + block.x * SCALE,
              top: top + block.y * SCALE,
              width: block.width * SCALE,
              height: block.height * SCALE,
              borderRadius: MARK_RADIUS * SCALE,
              backgroundImage: `linear-gradient(to bottom right, ${block.shades[0]}, ${block.shades[1]}, ${block.shades[2]})`,
              boxShadow: `0 2px 5px ${block.shades[2]}52`,
            }}
          />
        ))}
      </div>
    ),
    size
  );
}
