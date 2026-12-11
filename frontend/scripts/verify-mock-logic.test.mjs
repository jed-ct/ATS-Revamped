import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const fixturesDir = path.join(root, "src/lib/api/mock/fixtures");

function loadJson(name) {
  return JSON.parse(fs.readFileSync(path.join(fixturesDir, name), "utf8"));
}

test("Mock fixtures match exact SQL dump counts", () => {
  const alumni = loadJson("alumni.json");
  const addresses = loadJson("addresses.json");
  const alumniAddresses = loadJson("alumni_addresses.json");
  const educations = loadJson("educational_attainments.json");
  const employments = loadJson("employments.json");
  const statuses = loadJson("alumni_employment_statuses.json");
  const memberships = loadJson("alumni_memberships.json");
  const content = loadJson("content.json");

  assert.equal(alumni.length, 749);
  assert.equal(addresses.length, 1277);
  assert.equal(alumniAddresses.length, 2026);
  assert.equal(educations.length, 1039);
  assert.equal(employments.length, 528);
  assert.equal(statuses.length, 528);
  assert.equal(memberships.length, 237);
  assert.ok(content.news.length >= 6);
  assert.ok(content.featuredAlumni.length >= 5);
  assert.ok(content.albums.length >= 4);
});

test("All seeded content image assets exist in public/assets", () => {
  const content = loadJson("content.json");
  const checkAsset = (url) => {
    if (!url) return;
    assert.ok(url.startsWith("/assets/"), `Expected /assets/ path, got ${url}`);
    const full = path.join(root, "public", url);
    assert.ok(fs.existsSync(full), `Missing static asset: ${full}`);
  };

  for (const n of content.news) {
    checkAsset(n.imageUrl);
    checkAsset(n.image2);
    checkAsset(n.image3);
  }
  for (const a of content.featuredAlumni) {
    checkAsset(a.imageUrl);
  }
  for (const album of content.albums) {
    checkAsset(album.coverImageUrl);
    for (const p of album.photos) {
      checkAsset(p.imageUrl);
    }
  }
});

test("All 17 PH regional TopoJSON maps + world.json + ph.json exist in public/maps", () => {
  const mapsDir = path.join(root, "public/maps");
  assert.ok(fs.existsSync(path.join(mapsDir, "world.json")));
  assert.ok(fs.existsSync(path.join(mapsDir, "ph.json")));

  const regions = [
    "r1.json", "r2.json", "r3.json", "r4.json", "r5.json", "r6.json", "r7.json",
    "r8.json", "r9.json", "r10.json", "r11.json", "r12.json", "r13.json",
    "ncr.json", "car.json", "mimaropa.json", "barmm.json",
  ];
  for (const r of regions) {
    assert.ok(fs.existsSync(path.join(mapsDir, "ph-regions", r)), `Missing region map: ${r}`);
  }
});

test("No Next.js app/api route handlers exist (frontend stays cleanly decoupled)", () => {
  assert.equal(fs.existsSync(path.join(root, "src/app/api")), false);
  assert.equal(fs.existsSync(path.join(root, "src/app/layout.tsx")), false);
});
