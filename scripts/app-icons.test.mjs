import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync, execFileSync } from "node:child_process";
import { test } from "node:test";

const publicDir = new URL("../client/public/", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL("site.webmanifest", publicDir)));

test("all manifest PNGs have their declared sizes", () => {
  assert.equal(manifest.name, "Citizai");
  assert.equal(manifest.short_name, "Citizai");
  assert.equal(manifest.background_color, "#FFFFFF");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.start_url, "./");
  assert.ok(manifest.icons.some((icon) => icon.sizes === "192x192" && icon.purpose === "any"));
  assert.ok(manifest.icons.some((icon) => icon.sizes === "512x512" && icon.purpose === "any"));
  for (const icon of manifest.icons) {
    assert.equal(icon.type, "image/png");
    const png = readFileSync(new URL(icon.src, publicDir));
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
  }
});

test("ICO contains real 16, 32 and 48px frames", () => {
  const ico = readFileSync(new URL("favicon.ico", publicDir));
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.equal(ico.readUInt16LE(4), 3);
  const sizes = [];
  for (let i = 0; i < 3; i++) {
    const offset = 6 + i * 16;
    assert.equal(ico[offset], ico[offset + 1]);
    assert.ok(ico.readUInt32LE(offset + 8) > 0);
    sizes.push(ico[offset]);
  }
  assert.deepEqual(sizes.sort((a, b) => a - b), [16, 32, 48]);
});

test("the shared head references every browser icon and matches the manifest theme", () => {
  const html = readFileSync(new URL("../client/index.html", import.meta.url), "utf8");
  for (const file of ["favicon.ico", "favicon.svg", "favicon-light-32x32.png", "favicon-light-16x16.png",
    "favicon-dark-32x32.png", "favicon-dark-16x16.png",
    "apple-touch-icon.png", "site.webmanifest"]) {
    assert.ok(html.includes(`href="%BASE_URL%${file}"`), file);
  }
  assert.ok(html.includes(`<meta name="theme-color" content="${manifest.theme_color}"`));
  assert.ok(!html.includes('href="%BASE_URL%logo.svg"'), "the old SVG is a different mark");
});

test("adaptive SVG preserves the exact uploaded mask and switches only the fill", () => {
  const svg = readFileSync(new URL("favicon.svg", publicDir), "utf8");
  const embedded = svg.match(/href="data:image\/png;base64,([^"]+)"/);
  assert.ok(embedded);
  assert.deepEqual(Buffer.from(embedded[1], "base64"),
    readFileSync(new URL("../attached_assets/Citizai_icon_1773704198364.png", import.meta.url)));
  assert.ok(svg.includes("mask-type: alpha"));
  assert.match(svg, /\.mark\s*{\s*fill:\s*#000000;/);
  assert.match(svg, /@media\s*\(prefers-color-scheme:\s*dark\)\s*{\s*\.mark\s*{\s*fill:\s*#F5F5F5;/);
});

test("light and dark PNG fallbacks have identical transparent shapes and matching media links", () => {
  const imageTool = spawnSync("magick", ["-version"]).status === 0 ? "magick" : "convert";
  const html = readFileSync(new URL("../client/index.html", import.meta.url), "utf8");
  for (const size of [16, 32]) {
    const pixels = {};
    for (const theme of ["light", "dark"]) {
      const file = `favicon-${theme}-${size}x${size}.png`;
      const png = readFileSync(new URL(file, publicDir));
      assert.equal(png.readUInt32BE(16), size);
      assert.equal(png.readUInt32BE(20), size);
      assert.ok(html.includes(`href="%BASE_URL%${file}" media="(prefers-color-scheme: ${theme})"`));
      pixels[theme] = execFileSync(imageTool, [
        new URL(file, publicDir).pathname, "-depth", "8", "RGBA:-",
      ]);
      assert.equal(pixels[theme].length, size * size * 4);
    }
    assert.equal(pixels.light[3], 0, "transparent corner, not an opaque backplate");
    for (let i = 0; i < pixels.light.length; i += 4) {
      assert.equal(pixels.light[i + 3], pixels.dark[i + 3], "alpha/shape must not change");
      if (pixels.light[i + 3] > 0) {
        assert.deepEqual([...pixels.light.subarray(i, i + 3)], [0, 0, 0]);
        assert.deepEqual([...pixels.dark.subarray(i, i + 3)], [245, 245, 245]);
      }
    }
  }
});

test("maskable icon is opaque with all artwork inside the Android circular safe zone", () => {
  const maskable = manifest.icons.find((icon) => icon.purpose === "maskable");
  assert.equal(maskable?.sizes, "512x512");
  const imageTool = spawnSync("magick", ["-version"]).status === 0 ? "magick" : "convert";
  const pixels = execFileSync(imageTool, [
    new URL(maskable.src, publicDir).pathname, "-depth", "8", "RGBA:-",
  ], { maxBuffer: 2 * 1024 * 1024 });
  assert.equal(pixels.length, 512 * 512 * 4);
  let artworkPixels = 0;
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const i = (y * 512 + x) * 4;
      assert.equal(pixels[i + 3], 255, "maskable backgrounds must be opaque");
      if (Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) < 250) {
        artworkPixels++;
        assert.ok(Math.hypot(x - 255.5, y - 255.5) <= 204.8, `unsafe pixel at ${x},${y}`);
      }
    }
  }
  assert.ok(artworkPixels > 1000, "the padded icon still contains the logo");
});
