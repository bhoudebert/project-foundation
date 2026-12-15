import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { skillVersion } from "../skills/project-foundation/scripts/foundation.mjs";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const json = file => JSON.parse(read(file));

test("the release manifest, standalone skill, CLI, npm metadata and changelog agree", () => {
  const version = json(".release-please-manifest.json")["."];
  assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  const pkg = json("package.json");
  const lock = json("package-lock.json");
  assert.equal(skillVersion(), version);
  for (const metadata of [pkg, lock, lock.packages[""]]) {
    assert.equal(metadata.name, "project-foundation");
    assert.equal(metadata.version, version);
  }
  assert.equal(pkg.private, true);
  const heading = read("CHANGELOG.md").match(/^## \[?v?(\d+\.\d+\.\d+)(?=\]|\s|$)/m);
  assert.equal(heading?.[1], version);
});

test("one release updates the standalone VERSION file and only root npm versions", () => {
  const config = json("release-please-config.json");
  assert.deepEqual(Object.keys(config.packages), ["."]);
  assert.equal(config["include-component-in-tag"], false);
  assert.equal(config["include-v-in-tag"], true);
  const root = config.packages["."];
  assert.equal(root["release-type"], "simple");
  assert.equal(root["version-file"], "skills/project-foundation/VERSION");
  assert.deepEqual(root["extra-files"].map(file => [file.type, file.path, file.jsonpath]), [
    ["json", "package.json", "$.version"],
    ["json", "package-lock.json", "$.version"],
    ["json", "package-lock.json", "$.packages[''].version"],
  ]);
});

test("Foundation uses the built-in workflow token and supports a manual retry", () => {
  const workflow = read(".github/workflows/release.yml");
  assert.doesNotMatch(workflow, /RELEASE_PLEASE_TOKEN|\btoken:/);
  assert.match(workflow, /workflow_dispatch:/);
});
