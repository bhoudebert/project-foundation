import test from "node:test";
import assert from "node:assert/strict";
import { main, skillVersion } from "../skills/project-foundation/scripts/foundation.mjs";
import { selectRevision, reportVersion } from "../skills/project-foundation/scripts/lib/releases.mjs";

const sha = "a".repeat(40);
const other = "b".repeat(40);
const stable = { channel: "stable", ref: "v0.10.0", sha };

test("stable selects the highest numeric tag and peels annotated tags", () => {
  const refs = [other + "\trefs/heads/main", other + "\trefs/tags/v0.9.9",
    other + "\trefs/tags/v1.0.0-rc.1", other + "\trefs/tags/v0.10.0"];
  assert.equal(selectRevision(refs.join("\n"), "stable").ref, stable.ref);
  refs.push(sha + "\trefs/tags/v0.10.0^{}");
  assert.deepEqual(selectRevision(refs.join("\n"), "stable"), stable);
  assert.equal(selectRevision(refs.join("\n"), "main").sha, other);
  assert.throws(() => selectRevision(refs[0], "stable"), /--channel main/);
  assert.throws(() => selectRevision("", "main"), /Missing/);
});

test("remote comparison distinguishes identical versions and unknown sources", () => {
  for (const [source, matches] of [[sha, true], [other, false], [null, null]]) {
    let report;
    const code = reportVersion("0.10.0", source, { "check-remote": true, json: true },
      line => { report = JSON.parse(line); }, channel => { assert.equal(channel, "stable"); return stable; });
    assert.equal(code, matches ? 0 : 1);
    assert.deepEqual(report, { version: "0.10.0", sourceSha: source, remote: stable, matches });
  }
});

test("plain version stays script-compatible and channel selection is explicit", async () => {
  const lines = [];
  assert.equal(await main(["version"], line => lines.push(line)), 0);
  assert.deepEqual(lines, [skillVersion()]);
  await main(["version", "--json"], line => assert.equal(JSON.parse(line).version, skillVersion()));
  await assert.rejects(main(["version", "--channel", "main"]), /--channel/);
  await assert.rejects(main(["skills", "sync", "--channel", "main"]), /--channel/);
  await assert.rejects(main(["version", "--check-remote", "--channel", "beta"]), /stable or main/);
});
