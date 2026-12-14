import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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
  assert.equal(logs.filter(line => line.startsWith("npx ")).length, 1);
  assert.ok(!existsSync(lock));
});

test("sync delegates only missing required IDs, verifies lock and files, and is idempotent", t => {
  const { root, lock, out } = setup(t);
  const calls = [];
  const run = (dir, args) => {
    calls.push(args);
    assert.equal(dir, root);
    mkdirSync(path.join(dir, ".agents/skills/erp"), { recursive: true });
    writeFileSync(path.join(dir, ".agents/skills/erp/SKILL.md"), "# hi\n");
    save(lock, { version: 2, skills: { erp: { source: "acme/standards", computedHash: "93c36952d8843b33e68ae970ebabcc03e1687c9bb0dd1ecaf357060318952f55" } } });
  };
  const sync = () => skillsCommand(root, { data: team }, ["sync"], { apply: true }, out, run);
  assert.equal(sync(), 0);
  assert.equal(sync(), 0);
  writeFileSync(path.join(root, ".agents/skills/erp/SKILL.md"), "edited");
  assert.throws(sync, /local changes/);
  assert.deepEqual(calls, [["--yes", "skills@1.11.0", "add", "acme/standards", "--skill", "erp", "--yes"]]);
});

test("changing a locked source requires explicit approval and protects local edits", async t => {
  const { root, config, lock, call, logs } = setup(t);
  save(config, { catalog: { skills: { design: internal } }, skills: { required: ["design"] } });
  save(lock, { skills: { design: { source: "old/team", computedHash: "wrong" } } });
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
  assert.deepEqual(argv.slice(-3), ["--rename", "react-best-practices", "--yes"]);
  assert.match(argv[3], /^vercel-labs\/agent-skills@[a-f0-9]{40}$/);
});
