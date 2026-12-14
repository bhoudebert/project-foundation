import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { main, PROVENANCE } from "../skills/project-foundation/scripts/foundation.mjs";

function setup(t) {
  const root = mkdtempSync(path.join(tmpdir(), "adoption-"));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const target = path.join(root, "legacy");
  const config = path.join(root, "answers.json");
  const preset = path.join(root, "preset");
  mkdirSync(target);
  mkdirSync(preset);
  const publish = (version, more = {}) => writeFileSync(path.join(preset, "foundation.json"), JSON.stringify({
    name: "team", version, defaults: { header_max: 90 }, instructions: "Review " + version, ...more,
  }));
  publish("1.0.0");
  writeFileSync(config, JSON.stringify({ project_name: "Test", project_slug: "test", owner: "org",
    repo: "test", profile: "other", description: "Test", quality_cmd: "make check", header_max: 80 }));
  const file = name => path.join(target, name);
  const read = name => readFileSync(file(name), "utf8");
  const write = (name, value) => writeFileSync(file(name), value);
  const run = async (...args) => {
    const lines = [];
    const code = await main([...args, "--target", target], line => lines.push(line));
    return { code, lines };
  };
  const report = async (...args) => {
    const { code, lines } = await run(...args, "--json");
    return { code, ...JSON.parse(lines.join("\n")) };
  };
  const start = (...args) => report("adopt", "--config", config, "--preset", preset, "--modules", "agent-instructions", ...args);
  return { target, file, read, write, start, report, run, preset, publish, config };
}

test("adoption previews, extends scope, preserves originals and stays stable", async t => {
  const { target, file, read, write, start, report, run } = setup(t);
  write("Makefile", "check:\n\techo do-not-run");
  write("AGENTS.md", "Local rules");
  write(".gitignore", "local\n");
  const before = readdirSync(target);
  const preview = await start();
  assert.ok(preview.checks.includes("make check"));
  assert.deepEqual(preview.preserve, ["AGENTS.md"]);
  assert.ok(preview.create.includes("CLAUDE.md"));
  assert.deepEqual(before, readdirSync(target));
  const result = await start("--apply");
  assert.deepEqual(result.create, preview.create);
  assert.equal(read("AGENTS.md"), "Local rules");
  assert.ok(!existsSync(file("README.md")));
  assert.ok(!existsSync(file(".github/workflows")));
  assert.equal((await report("audit")).code, 1);
  const args = ["adopt", "--modules", "community", "--accept", "AGENTS.md=local team policy", "--accept", ".gitignore=existing rules", "--apply"];
  await report(...args);
  assert.ok(existsSync(file("README.md")));
  assert.ok(!existsSync(file("LICENSE")));
  const snapshot = read(PROVENANCE);
  assert.equal(JSON.parse(snapshot).files["AGENTS.md"], undefined);
  assert.deepEqual((await report(...args)).create, []);
  assert.equal(read(PROVENANCE), snapshot);
  const audit = await report("audit");
  assert.equal(audit.code, 0);
  assert.equal(audit.accepted.length, 2);
  assert.deepEqual(audit.overrides, ["header_max"]);
  assert.equal(read(PROVENANCE), snapshot);
  assert.equal((await run("upgrade", "--apply")).code, 0);
  assert.equal(read(".gitignore"), "local\n");
  assert.equal(read("AGENTS.md"), "Local rules");
  assert.ok(!existsSync(file(".github/workflows")));
  write("AGENTS.md", "changed");
  assert.deepEqual((await report("audit")).review, ["AGENTS.md"]);
  rmSync(file("CLAUDE.md"));
  assert.deepEqual((await report("audit")).missing, ["CLAUDE.md"]);
});

test("preset refresh requires a new review, remote reads are explicit, skills stay local", async t => {
  const { file, start, publish, report, run, write, preset } = setup(t);
  write("AGENTS.md", "local");
  await start("--accept", "AGENTS.md=custom", "--apply");
  publish("1.1.0", { skills: { required: ["pdf"], recommended: ["frontend-design"] } });
  assert.equal((await report("audit")).code, 0);
  assert.equal((await report("audit", "--check-remote")).code, 1);
  assert.equal((await run("upgrade", "--preset-only", "--apply")).code, 0);
  rmSync(preset, { recursive: true });
  const result = await report("audit");
  assert.deepEqual(result.review, ["AGENTS.md"]);
  assert.deepEqual(result.required, ["pdf (missing)"]);
  assert.deepEqual(result.recommended, ["frontend-design"]);
  assert.equal(result.code, 1);
  assert.ok(!existsSync(file(".agents")));
});

test("validation and link checks precede writes, and audit never applies", async t => {
  const { target, file, run, start, config } = setup(t);
  await assert.rejects(run("audit", "--apply"), /Invalid options/);
  await assert.rejects(run("adopt", "--apply"), /config/);
  await assert.rejects(run("adopt", "--modules", "nope"), /Unknown/);
  await assert.rejects(start("--apply", "--accept", "missing=why"), /differing/);
  await assert.rejects(run("adopt", "--config", config, "--modules", "ci", "--apply"), /needs hooks/);
  assert.deepEqual(readdirSync(target), []);
  symlinkSync(path.dirname(target), file(".github"), "dir");
  await assert.rejects(start("--apply"), /linked path/);
  assert.deepEqual(readdirSync(target), [".github"]);
});

test("audit works on existing init projects and exposes pending manual reviews", async t => {
  const { run, report, config, preset, publish, write } = setup(t);
  await run("init", "--config", config, "--preset", preset);
  assert.equal((await report("audit")).code, 0);
  await assert.rejects(run("adopt", "--apply"), /Already initialized/);
  write("AGENTS.md", "custom");
  publish("1.1.0");
  assert.equal((await run("upgrade", "--preset-only", "--apply")).code, 1);
  assert.ok((await report("audit")).violations.includes("Pending merge AGENTS.md"));
});

test("generic projects reuse an explicit quality command and repeated adoption is stable", async t => {
  const { report, read, write, config, preset, file } = setup(t);
  write("Makefile", "check:\n\techo do-not-run");
  const args = ["adopt", "--config", config, "--preset", preset, "--modules", "ci,hooks,agent-instructions", "--apply"];
  await report(...args);
  for (const name of [".github/workflows/ci.yml", ".githooks/pre-push", "AGENTS.md"]) assert.match(read(name), /make check/);
  assert.doesNotMatch(read(".github/workflows/ci.yml"), /Replace this step/);
  const snapshot = read(PROVENANCE);
  assert.deepEqual((await report(...args)).create, []);
  assert.equal(read(PROVENANCE), snapshot);
  assert.equal((await report("audit")).code, 0);
  assert.ok(!existsSync(file(".agents")));
});

test("linked leaf is preserved and review never follows its target", async t => {
  const { file, start, run, report, read } = setup(t);
  symlinkSync("absent", file("CLAUDE.md"));
  await start("--apply", "--accept", "CLAUDE.md=managed link");
  assert.equal((await report("audit")).code, 0);
  await run("upgrade", "--apply");
  assert.ok(!existsSync(file("absent")));
  rmSync(file("CLAUDE.md"));
  symlinkSync("AGENTS.md", file("CLAUDE.md"));
  assert.deepEqual((await report("audit")).review, ["CLAUDE.md"]);
  assert.ok(read("AGENTS.md").includes("make check"));
});
