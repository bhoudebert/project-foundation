import { execFileSync } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, realpathSync, symlinkSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { resolveCatalog, skillsCommand } from "../skills/project-foundation/scripts/lib/catalog.mjs";
import { main } from "../skills/project-foundation/scripts/foundation.mjs";

const internal = { source: "acme/standards", skill: "design" };
const team = {
  catalog: { exclude: ["pdf"], skills: { "frontend-design": internal, erp: { ...internal, skill: "erp" } } },
  skills: { required: ["erp"], recommended: ["frontend-design"], forbidden: ["webapp-testing"] },
};
const save = (file, data) => writeFileSync(file, JSON.stringify(data));
function setup(t) {
  const root = mkdtempSync(path.join(tmpdir(), "catalog-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q", root]);
  const logs = [];
  const out = line => logs.push(line);
  const call = (...args) => main([...args, "--target", root], out);
  const lock = path.join(root, "skills-lock.json");
  const config = path.join(root, "foundation.skills.json");
  return { root, config, lock, logs, out, call };
}

test("complete overrides, exclusions and project policy compose without mutating defaults", () => {
  const { entries } = resolveCatalog(team, { skills: { excluded: ["frontend-design"] } });
  assert.equal(entries.has("pdf"), false);
  assert.equal(entries.get("erp").policy, "required");
  const item = entries.get("frontend-design");
  assert.equal(item.policy, "excluded");
  assert.equal(item.overrides, "Foundation");
  assert.equal(item.ref, undefined);
  assert.equal(resolveCatalog().entries.get("frontend-design").source, "anthropics/skills");
  assert.deepEqual([...resolveCatalog({ catalog: { mode: "replace", skills: { design: internal } } }).entries.keys()], ["design"]);
});

test("project replacement cannot redirect a mandatory skill, discard it or weaken bans", () => {
  for (const skills of [{}, { erp: internal }]) {
    assert.throws(() => resolveCatalog(team, { catalog: { mode: "replace", skills } }), /required/);
  }
  assert.throws(() => resolveCatalog(team, { skills: { excluded: ["erp"] } }), /required/);
  assert.throws(() => resolveCatalog(team, { skills: { required: ["webapp-testing"] } }), /required/);
  assert.throws(() => resolveCatalog({ skills: { required: ["unknown"] } }), /Unknown/);
});

test("reject malformed sources, unsafe IDs, command injection and unrecognised providers", () => {
  for (const override of [{ source: "--help" }, { skill: "*" }, { ref: "main" }, { provider: "shell" }, { command: "true" }]) {
    assert.throws(() => resolveCatalog({ catalog: { skills: { a: { ...internal, ...override } } } }));
  }
  assert.throws(() => resolveCatalog({ catalog: { skills: { "../bad": internal } } }));
  assert.throws(() => resolveCatalog({ catalog: { mode: "merge" } }));
});

test("project init reports recommendations and required drift, never installs on init or upgrade", async t => {
  const { root, logs, call, lock, config } = setup(t);
  const preset = path.join(root, "team");
  mkdirSync(preset);
  save(path.join(preset, "foundation.json"), { name: "team", version: "1.0.0", defaults: {}, ...team });
  const answers = path.join(root, "answers.json");
  save(answers, { profile: "node", project_name: "Demo", project_slug: "demo", description: "Local", owner: "org", repo: "demo" });
  await call("init", "--preset", preset, "--config", answers);
  assert.ok(logs.some(line => line.includes("frontend-design  recommended")));
  assert.equal(await call("status"), 1);
  await call("upgrade", "--apply");
  assert.ok(!existsSync(lock));
  save(config, { skills: { excluded: ["frontend-design"] } });
  await call("skills", "info", "frontend-design");
  assert.match(logs.at(-1), /"policy": "excluded"/);
  await assert.rejects(call("skills", "add", "webapp-testing", "--apply"), /Forbidden/);
  await call("skills", "sync");
  assert.equal(logs.filter(line => line.includes("npx ")).length, 1);
  assert.ok(!existsSync(lock));
});

test("sync delegates only missing required IDs, verifies lock and files, and is idempotent", t => {
  const { root, lock, out } = setup(t);
  const calls = [];
  const run = (dir, args) => {
    calls.push(args);
    assert.notEqual(dir, root);
    mkdirSync(path.join(dir, ".agents/skills/erp"), { recursive: true });
    writeFileSync(path.join(dir, ".agents/skills/erp/SKILL.md"), "# hi\n");
    save(path.join(dir, "skills-lock.json"), { version: 2, skills: { erp: { sourceType: "github", source: "acme/standards", computedHash: "93c36952d8843b33e68ae970ebabcc03e1687c9bb0dd1ecaf357060318952f55" } } });
  };
  const sync = () => skillsCommand(root, { data: team }, ["sync"], { apply: true }, out, run);
  assert.equal(sync(), 0);
  assert.equal(sync(), 0);
  writeFileSync(path.join(root, ".agents/skills/erp/SKILL.md"), "edited");
  assert.throws(sync, /local changes/);
  assert.deepEqual(calls, [["--yes", "skills@1.11.0", "add", "acme/standards", "--skill", "erp", "--agent", "codex", "--yes"]]);
});

test("changing a locked source requires explicit approval and protects local edits", async t => {
  const { root, config, lock, call, logs } = setup(t);
  save(config, { catalog: { skills: { design: internal } }, skills: { required: ["design"] } });
  save(lock, { version: 2, skills: { design: { source: "old/team", computedHash: "wrong" } } });
  mkdirSync(path.join(root, ".agents/skills/design"), { recursive: true });
  writeFileSync(path.join(root, ".agents/skills/design/SKILL.md"), "mine");
  assert.equal(await call("skills", "check"), 1);
  await call("skills", "sync");
  assert.ok(logs.some(line => line.includes("old/team")));
  await assert.rejects(call("skills", "sync", "--apply"), /acceptance/);
  await assert.rejects(call("skills", "sync", "--apply", "--accept-source", "design=acme/standards/design"), /local changes/);
});

test("provider success without installation is an error and a renamed skill uses its stable ID", t => {
  const { root, out } = setup(t);
  let argv;
  assert.throws(() => skillsCommand(root, undefined, ["add", "react-best-practices"], { apply: true }, out,
    (_, args) => { argv = args; }), /not confirmed/);
  assert.deepEqual(argv.slice(-5), ["--rename", "react-best-practices", "--agent", "codex", "--yes"]);
  assert.match(argv[3], /^vercel-labs\/agent-skills@[a-f0-9]{40}$/);
});

test("doctor is local and Claude links only on request without downloading the skill again", async t => {
  const { root, lock, call, logs } = setup(t);
  const dir = path.join(root, ".agents/skills/ponytail");
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "SKILL.md"), "# hi\n");
  const { source, ref } = resolveCatalog().entries.get("ponytail");
  save(lock, { version: 2, skills: { ponytail: { source, commit: ref, computedHash: "93c36952d8843b33e68ae970ebabcc03e1687c9bb0dd1ecaf357060318952f55" } } });
  await call("skills", "doctor");
  assert.ok(logs.some(line => line.includes("ponytail") && line.includes("Claude path: missing")));
  const link = path.join(root, ".claude/skills/ponytail");
  await call("skills", "add", "ponytail", "--apply");
  await call("skills", "add", "ponytail", "--agent", "claude-code");
  assert.ok(!existsSync(link));
  await call("skills", "add", "ponytail", "--agent", "claude-code", "--apply");
  assert.equal(realpathSync(link), realpathSync(dir));
  await call("skills", "doctor");
  assert.ok(logs.some(line => line.includes("ponytail") && line.includes("Claude path: linked")));
  assert.ok(!logs.some(line => line.includes("npx ")));
});

test("reject personal destinations, unsafe paths and unsupported agent targets", async t => {
  const { root, call } = setup(t);
  await assert.rejects(call("skills", "add", "pdf", "--agent", "global"), /Choose --agent/);
  await assert.rejects(call("skills", "add", "pdf", "--global"), /Unknown option/);
  const nested = path.join(root, "sub");
  mkdirSync(nested);
  await assert.rejects(main(["skills", "add", "pdf", "--target", nested, "--apply"], () => {}), /Git repository root/);
  symlinkSync(nested, path.join(root, ".claude"), "dir");
  await assert.rejects(call("skills", "add", "pdf", "--agent", "claude-code", "--apply"), /linked path/);
  symlinkSync(nested, path.join(root, ".agents"), "dir");
  await assert.rejects(call("skills", "add", "pdf", "--apply"), /linked path/);
  assert.ok(!existsSync(path.join(nested, "skills")));
});

test("reject a staged source mismatch without importing provider side effects", t => {
  const { root, lock, out } = setup(t);
  const run = scratch => {
    mkdirSync(path.join(scratch, ".agents/skills/erp"), { recursive: true });
    writeFileSync(path.join(scratch, ".agents/skills/erp/SKILL.md"), "unexpected");
    save(path.join(scratch, "skills-lock.json"), { version: 2, skills: { erp: { source: "other/erp" } } });
    writeFileSync(path.join(scratch, "unrelated"), "discard");
  };
  assert.throws(() => skillsCommand(root, { data: team }, ["sync"], { apply: true }, out, run), /Unexpected skill/);
  for (const file of [lock, path.join(root, ".agents"), path.join(root, "unrelated")]) assert.ok(!existsSync(file));
});

test("explicit Foundation bootstrap uses the project installer and can link Claude locally", t => {
  const { root, out } = setup(t);
  let downloads = 0;
  const add = apply => skillsCommand(root, undefined, ["add", "project-foundation"], { apply, agent: "claude-code" }, out, (dir, args) => {
    downloads++;
    assert.equal(args[3], "bhoudebert/project-foundation@" + "a".repeat(40));
    assert.ok(!args.includes("--global"));
    mkdirSync(path.join(dir, ".agents/skills/project-foundation"), { recursive: true });
    writeFileSync(path.join(dir, ".agents/skills/project-foundation/SKILL.md"), "# hi\n");
    save(path.join(dir, "skills-lock.json"), { version: 2, skills: { "project-foundation": {
      sourceType: "github", source: "bhoudebert/project-foundation", commit: "a".repeat(40), computedHash: "93c36952d8843b33e68ae970ebabcc03e1687c9bb0dd1ecaf357060318952f55",
    } } });
  }, channel => { assert.equal(channel, "stable"); return "a".repeat(40); });
  assert.equal(add(false), 0);
  assert.equal(downloads, 0);
  assert.equal(add(true), 0);
  assert.equal(add(true), 0);
  assert.equal(downloads, 1);
  assert.equal(realpathSync(path.join(root, ".claude/skills/project-foundation")), path.join(root, ".agents/skills/project-foundation"));
});

test("doctor and isolated Foundation update respect pins, local edits and repeated calls", t => {
  const { root, lock, out, logs } = setup(t);
  const id = "project-foundation";
  const old = "1".repeat(40);
  const revision = "2".repeat(40);
  const seed = (dir, commit) => {
    const folder = path.join(dir, ".agents/skills", id);
    mkdirSync(folder, { recursive: true });
    writeFileSync(path.join(folder, "SKILL.md"), "# hi\n");
    save(path.join(dir, "skills-lock.json"), { version: 2, skills: { [id]: {
      sourceType: "github", source: "bhoudebert/project-foundation", commit,
      computedHash: "93c36952d8843b33e68ae970ebabcc03e1687c9bb0dd1ecaf357060318952f55",
    } } });
  };
  seed(root, old);
  skillsCommand(root, undefined, ["doctor"], {}, out);
  assert.ok(logs.some(line => line.startsWith(id) && line.includes("installed")));
  let downloads = 0;
  const update = (apply, received = revision, channel) => skillsCommand(root, undefined, ["update", id], { apply, channel }, out, (dir, args) => {
    assert.notEqual(root, dir);
    assert.equal(args[3], "bhoudebert/project-foundation@" + revision);
    downloads++;
    seed(dir, received);
  }, selected => { assert.equal(selected, channel ?? "stable"); return revision; });
  assert.equal(update(false, revision, "main"), 0);
  assert.equal(update(false), 0);
  assert.equal(downloads, 0);
  assert.throws(() => update(true, old), /Unexpected skill/);
  assert.equal(JSON.parse(readFileSync(lock)).skills[id].commit, old);
  assert.equal(update(true), 0);
  assert.equal(update(true), 0);
  assert.equal(downloads, 2);
  assert.equal(JSON.parse(readFileSync(lock)).skills[id].commit, revision);
  writeFileSync(path.join(root, ".agents/skills", id, "SKILL.md"), "mine");
  assert.throws(() => update(true), /clean, locked/);
});

test("sync includes the stable project copy only on opt-in and restores its lock offline", t => {
  const { root, lock, out, logs } = setup(t);
  const sha = "c".repeat(40);
  let queries = 0;
  const sync = installFoundation => skillsCommand(root, undefined, ["sync"], { installFoundation }, out,
    () => assert.fail("preview must not install"), channel => {
      assert.equal(channel, "stable");
      queries++;
      return sha;
    });
  sync(false);
  assert.equal(queries, 0);
  sync(true);
  assert.equal(queries, 1);
  assert.ok(logs.at(-2).includes("bhoudebert/project-foundation@" + sha));
  save(lock, { version: 2, skills: { "project-foundation": {
    sourceType: "github", source: "bhoudebert/project-foundation", commit: sha,
  } } });
  sync(true);
  assert.equal(queries, 1);
  assert.ok(logs.at(-2).includes("bhoudebert/project-foundation@" + sha));
});
