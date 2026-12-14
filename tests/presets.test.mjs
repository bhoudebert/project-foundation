import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { main, PROVENANCE } from "../skills/project-foundation/scripts/foundation.mjs";
import { validate } from "../skills/project-foundation/scripts/lib/presets.mjs";

const read = file => readFileSync(file, "utf8");
const write = (file, data) => writeFileSync(file, JSON.stringify(data));
const answers = { profile: "node", project_name: "Demo", project_slug: "demo", description: "Local", owner: "org", repo: "demo", header_max: 77 };

function setup(t) {
  const root = mkdtempSync(path.join(tmpdir(), "presets-"));
  const project = path.join(root, "project");
  const source = path.join(root, "source");
  const config = path.join(root, "answers.json");
  const manifest = path.join(source, "foundation.json");
  const record = () => JSON.parse(read(path.join(project, PROVENANCE)));
  const env = { ...process.env };
  t.after(() => {
    process.env = env;
    rmSync(root, { recursive: true, force: true });
  });
  process.env.PROJECT_FOUNDATION_HOME = path.join(root, "home");
  write(config, answers);
  const logs = [];
  const run = (...args) => main(args, line => logs.push(line), { isTTY: false });
  const git = (...args) => execFileSync("git", ["-C", source, ...args], { encoding: "utf8" }).trim();
  return { root, project, source, config, manifest, record, logs, run, git };
}

test("release, pin, clone without aliases, preview and upgrade through a local GitHub stand-in", async t => {
  const { project, source, manifest, config, record, logs, run, git } = setup(t);
  const preset = (...args) => run("preset", ...args, "--target", source);
  await preset("init", "team");
  const data = { ...JSON.parse(read(manifest)), defaults: { header_max: 99, body_max: 110 },
    instructions: "Review tickets.", templates: { "SECURITY.md": "# @@project_name@@ disclosure" } };
  write(manifest, data);
  await preset("validate");
  await preset("preview");
  assert.ok(logs.some(line => line.includes("Review tickets.")));
  git("init", "-q");
  git("switch", "-qc", "release");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.org");
  git("add", "foundation.json");
  git("commit", "-qm", "initial");
  await preset("release");
  assert.equal(git("tag"), "");
  await preset("release", "--apply");
  const first = git("rev-parse", "HEAD");
  write(manifest, { ...data, defaults: { body_max: 123 }, instructions: "Review linked tickets." });
  git("commit", "-qam", "new instructions");
  await preset("release", "minor", "--apply");
  assert.equal(git("tag"), "v1.0.0\nv1.1.0");
  Object.assign(process.env, {
    GIT_ALLOW_PROTOCOL: "file", GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "url.file://" + source + ".insteadOf", GIT_CONFIG_VALUE_0: "https://github.com/org/team.git",
  });
  await run("preset", "add", "shared", "github:org/team");
  await run("preset", "list");
  assert.ok(logs.includes("shared  github:org/team"));
  await run("init", "--preset", "shared@1.0.0", "--target", project, "--config", config);
  assert.equal(record().preset.commit, first);
  assert.equal(record().answers.body_max, 110);
  assert.equal(read(path.join(project, "SECURITY.md")), "# Demo disclosure");
  process.env.PROJECT_FOUNDATION_HOME += "-fresh";
  process.env.GIT_ALLOW_PROTOCOL = "none";
  assert.equal(await run("status", "--target", project), 0);
  assert.equal(await run("upgrade", "--target", project, "--apply"), 0);
  assert.equal(record().preset.commit, first);
  process.env.GIT_ALLOW_PROTOCOL = "file";
  assert.equal(await run("status", "--check-remote", "--target", project), 1);
  await run("upgrade", "--target", project, "--preset-only");
  assert.equal(record().preset.commit, first);
  await run("upgrade", "--target", project, "--preset-only", "--apply");
  assert.equal(record().preset.data.version, "1.1.0");
  assert.equal(record().answers.header_max, 77);
  assert.equal(record().answers.body_max, 123);
  assert.match(read(path.join(project, "AGENTS.md")), /Review linked tickets/);
  assert.equal(await run("status", "--check-remote", "--target", project), 0);
});

test("export only conventions, attach to an existing project and keep local edits", async t => {
  const { project, source, manifest, config, record, run } = setup(t);
  await run("init", "--config", config, "--target", project);
  const args = ["preset", "export", "shared", "--from", project, "--target", source];
  await run(...args);
  assert.ok(!existsSync(manifest));
  await run(...args, "--apply");
  const data = JSON.parse(read(manifest));
  assert.deepEqual(data.defaults, { header_max: 77 });
  write(manifest, { ...data, instructions: "Add ticket." });
  const file = path.join(project, "AGENTS.md");
  writeFileSync(file, "mine");
  await run("preset", "switch", source, "--target", project);
  assert.equal(record().preset, undefined);
  assert.ok(!existsSync(file + ".upstream"));
  assert.equal(await run("preset", "switch", source, "--target", project, "--apply"), 1);
  assert.equal(read(file), "mine");
  assert.match(read(file + ".upstream"), /Add ticket/);
  assert.equal(record().preset.source, source);
  assert.equal(await run("status", "--target", project), 1);
  writeFileSync(file, read(file + ".upstream") + "\nMy own rules");
  rmSync(file + ".upstream");
  await run("upgrade", "--target", project, "--apply");
  assert.equal(await run("status", "--target", project), 0);
  assert.match(read(file), /My own rules/);
  assert.ok(!existsSync(file + ".upstream"));
  await assert.rejects(run("preset", "init", "--target", source), /overwrite/);
});

test("invalid sources and executable or unknown overrides fail before generation", async t => {
  const { run, project, config } = setup(t);
  for (const invalid of [{ defaults: { setup_cmd: "unsafe" } }, { templates: { "../foo": "x" } }, { version: "latest" }]) {
    assert.throws(() => validate({ name: "test", version: "1.0.0", defaults: {}, ...invalid }));
  }
  await assert.rejects(run("init", "--preset", "github:user:secret@host/repo", "--target", project, "--config", config), /Expected/);
  assert.ok(!existsSync(project));
});

test("organization suggestions follow origin only during setup and a local source can go offline", async t => {
  const { suggestedPreset } = await import("../skills/project-foundation/scripts/lib/presets.mjs");
  const { project, source, manifest, config, run, record } = setup(t);
  await run("preset", "init", "team", "--target", source);
  await run("preset", "add", "team", source, "--org", "Acme");
  execFileSync("git", ["init", "-q", project]);
  execFileSync("git", ["-C", project, "remote", "add", "origin", "git@github.com:acme/example.git"]);
  assert.equal(suggestedPreset(project), source);
  await run("init", "--preset", "team", "--target", project, "--config", config);
  rmSync(manifest);
  await run("upgrade", "--target", project, "--set", "body_max=130", "--apply");
  assert.equal(record().answers.body_max, 130);
  assert.equal(record().preset.source, source);
  await assert.rejects(run("upgrade", "--target", project, "--check-remote"), /Missing/);
});
