import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { examples } from "../site/src/profiles.mjs";

test("the website compares effective project policies without mixing profile content", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "site-presets-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const panels = examples(dir, {
    project_name: "billing",
    project_slug: "billing",
    description: "Invoices",
    owner: "acme",
    repo: "billing",
    profile: "node",
  });
  const [internal, publicPanel] = panels.split('data-example="opensource"');
  for (const html of [internal, publicPanel]) {
    assert.match(html, /main required/);
    assert.match(html, /systematic-debugging/);
    assert.ok(!html.includes(dir));
  }
  assert.match(internal, /ponytail/);
  assert.doesNotMatch(internal, /codeql\.yml/);
  assert.match(publicPanel, /codeql\.yml/);
  assert.doesNotMatch(publicPanel, /ponytail/);
});
