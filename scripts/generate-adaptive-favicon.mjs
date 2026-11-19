import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const source = readFileSync(new URL("../attached_assets/Citizai_icon_1773704198364.png", import.meta.url));
assert.equal(source.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
const width = source.readUInt32BE(16);
const height = source.readUInt32BE(20);

// Embed the original, unchanged PNG as an alpha mask, rather than tracing its
// outline. Only the rectangle's color changes; every part of the shape stays
// identical. Embedding also makes the SVG self-contained in favicon contexts.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Citizai">
  <style>
    :root { color-scheme: light dark; }
    .mark { fill: #000000; }
    @media (prefers-color-scheme: dark) {
      .mark { fill: #F5F5F5; }
    }
  </style>
  <defs>
    <mask id="citizai-mark" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}" style="mask-type: alpha">
      <image width="${width}" height="${height}" href="data:image/png;base64,${source.toString("base64")}" />
    </mask>
  </defs>
  <rect class="mark" width="${width}" height="${height}" mask="url(#citizai-mark)" />
</svg>
`;
writeFileSync(new URL("../client/public/favicon.svg", import.meta.url), svg);
