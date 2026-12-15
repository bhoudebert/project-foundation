import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveCatalog } from "../skills/project-foundation/scripts/lib/catalog.mjs";
import { examples, personal, previewPolicies } from "../site/src/profiles.mjs";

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
  const [, internal, publicPanel, payments] = panels.split(/data-example="(?:internal|opensource|payments)"/);
  for (const html of [internal, publicPanel, payments]) {
    assert.match(html, /main required/);
    assert.match(html, /change-review/);
    assert.ok(!html.includes(dir));
  }
  assert.match(payments, /payment-audit/);
  assert.doesNotMatch(internal + publicPanel, /payment-audit/);
  assert.match(internal, /release-notes/);
  assert.doesNotMatch(internal, /codeql\.yml/);
  assert.match(publicPanel, /codeql\.yml/);
  assert.doesNotMatch(publicPanel, /release-notes/);
});

test("personal preset starts empty and skill preview explains each policy", () => {
  assert.equal(resolveCatalog(personal).entries.size, 0);
  const html = previewPolicies();
  for (const policy of ["available", "recommended", "required", "forbidden"]) {
    assert.ok(html.includes(`data-policy="${policy}"`));
  }
  assert.match(html, /skills-lock.json/);
  assert.doesNotMatch(html, /example\/training/);
});
