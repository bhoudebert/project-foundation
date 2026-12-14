import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { main } from "../skills/project-foundation/scripts/foundation.mjs";
import { resolveCatalog } from "../skills/project-foundation/scripts/lib/catalog.mjs";

function setup(t) {
  const root = mkdtempSync(path.join(tmpdir(), "inspect-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const from = path.join(root, "legacy");
  const target = path.join(root, "team");
  mkdirSync(from);
  const write = (name, value) => {
    const file = path.join(from, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, typeof value === "string" ? value : JSON.stringify(value));
  };
  async function run(...args) {
    const lines = [];
    assert.equal(await main(args, line => lines.push(line), { isTTY: false }), 0);
    return lines.join("\n");
  }
  const inspect = async () => JSON.parse(await run("inspect", "--target", from, "--json"));
  const extract = (...args) => run("preset", "extract", "team", "--from", from, "--target", target, ...args);
  return { root, from, target, write, run, inspect, extract };
}

test("unmanaged repository to preview, validated preset and a different consumer", async t => {
  const { root, from, target, write, run, inspect, extract } = setup(t);
  write("AGENTS.md", "PRIVATE instructions");
  write("SECURITY.md", "PRIVATE disclosure");
  write("Makefile", "check:\n\techo PRIVATE");
  write("justfile", "test:\n  echo PRIVATE");
  write("package.json", { name: "PRIVATE", scripts: { quality: "echo PRIVATE" } });
  write(".commitlintrc.json", { rules: { "header-max-length": [2, "always", 83], "body-max-line-length": [0, "always", 90] } });
  write(".github/workflows/check.yml", "  - uses: github/codeql-action/init@v4\n  - uses: googleapis/release-please-action@v4");
  write(".github/dependabot.yaml", "version: 2");
  write(".git/refs/remotes/origin/HEAD", "ref: refs/remotes/origin/trunk\n");
  write("flake.nix", "PRIVATE");
  const { source, skill, ref } = resolveCatalog().entries.get("frontend-design");
  write("skills-lock.json", { version: 2, skills: {
    "frontend-design": { sourceType: "github", source, skillName: skill, commit: ref },
    pdf: { sourceType: "github", source: "PRIVATE", commit: ref },
  } });
  write(".agents/skills/frontend-design/SKILL.md", "PRIVATE");
  write(".agents/skills/pdf/SKILL.md", "PRIVATE");
  const snapshot = () => readdirSync(from, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile()).map(e => [e.parentPath, e.name, readFileSync(path.join(e.parentPath, e.name), "utf8")]).sort();
  const original = snapshot();
  const report = await inspect();
  assert.equal(report.managed, false);
  assert.deepEqual(report.checks, ["npm run quality", "make check", "just test"]);
  assert.equal(report.evidence.codeql, ".github/workflows/check.yml");
  assert.ok(report.review.includes("AGENTS.md"));
  assert.doesNotMatch(JSON.stringify(report), /PRIVATE/);
  const preview = await extract();
  assert.doesNotMatch(preview, /PRIVATE|quality|profile|check/);
  assert.equal(existsSync(target), false);
  const data = JSON.parse(preview);
  assert.deepEqual(data.defaults, { nix: true, dependabot: true, codeql: true, release_please: true, default_branch: "trunk", header_max: 83 });
  assert.deepEqual(data.skills, { recommended: ["frontend-design"] });
  await extract("--apply");
  assert.equal(readFileSync(path.join(target, "foundation.json"), "utf8"), preview);
  await assert.rejects(extract("--apply"), /overwrite/);
  await run("preset", "validate", "--target", target);
  await run("preset", "preview", "--target", target);
  const config = path.join(root, "config.json");
  writeFileSync(config, JSON.stringify({ profile: "python", project_name: "New", project_slug: "new", owner: "org", repo: "new", description: "Test", nix: false }));
  const project = path.join(root, "consumer");
  await run("init", "--config", config, "--target", project, "--preset", target);
  const record = JSON.parse(readFileSync(path.join(project, ".project-foundation.json")));
  assert.equal(record.answers.nix, false);
  assert.equal(record.answers.header_max, 83);
  assert.equal(record.answers.default_branch, "trunk");
  assert.deepEqual(snapshot(), original);
});

test("unknown signals stay unset and links cannot redirect inspection or output", async t => {
  const { root, from, write, run, inspect, extract } = setup(t);
  write("package.json", "{bad");
  write(".github/workflows/ci.yml", "# uses: github/codeql-action/init@v4");
  write("services/app/go.mod", "module example");
  write("services/api/Cargo.toml", "");
  symlinkSync(path.join(from, "package.json"), path.join(from, "flake.nix"));
  const alias = path.join(root, "alias");
  symlinkSync(from, alias, "dir");
  const report = await inspect();
  assert.deepEqual(report.stacks.map(s => s.profile), ["rust", "go"]);
  assert.match(report.warnings.join(), /Invalid JSON/);
  assert.deepEqual(JSON.parse(await extract()).defaults, {});
  for (const dir of [from, path.join(from, "child"), path.join(alias, "child")]) {
    await assert.rejects(run("preset", "extract", "team", "--from", from, "--target", dir, "--apply"), /outside/);
  }
  await assert.rejects(run("inspect", "--apply"), /Expected inspect/);
  await assert.rejects(run("preset", "extract", "team", "--apply"), /Expected preset extract/);
  assert.equal(existsSync(path.join(from, "child")), false);
});
