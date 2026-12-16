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

test("pre-adoption audits and policy checks use an explicit preset without recording it", async t => {
  const { target, publish, report, preset, run, file, write, config } = setup(t);
  publish("1.2.0", { skills: { required: ["pdf", "systematic-debugging", "gdpr-compliant"] } });
  mkdirSync(file("openspec"));
  write("package.json", JSON.stringify({ scripts: { quality: "echo NEVER_RUN" }, "simple-git-hooks": { "commit-msg": "private" } }));
  write("flake.nix", "");
  const before = readdirSync(target);
  const local = await run("skills", "check");
  assert.match(local.lines.join(" "), /no organization preset evaluated/);
  const checked = await run("skills", "check", "--preset", preset);
  assert.equal(checked.code, 1);
  assert.match(checked.lines.join(" "), /team@1.2.0, 3 required/);
  const provisional = await report("audit", "--preset", preset);
  assert.equal(provisional.code, 1);
  assert.ok(provisional.provisional && provisional.preflight);
  assert.equal(provisional.required.length, 3);
  assert.ok(provisional.violations.some(v => v.includes("hook manager")));
  const draft = JSON.parse((await run("inspect", "--answers")).lines[0]);
  assert.deepEqual(draft, provisional.suggestedAnswers);
  assert.equal(draft.owner, null);
  assert.equal(draft.spec_driven, true);
  assert.equal(draft.nix, true);
  assert.equal(draft.quality_cmd, "npm run quality");
  assert.doesNotMatch(JSON.stringify(draft), /NEVER_RUN|private/);
  const exact = await report("audit", "--preset", preset, "--config", config, "--modules", "decisions");
  assert.equal(exact.provisional, false);
  assert.equal(exact.required.length, 3);
  assert.ok(exact.missing.includes("docs/README.md"));
  assert.deepEqual(exact.create, []);
  await assert.rejects(run("audit", "--preset", preset, "--apply"), /Invalid options/);
  assert.deepEqual(readdirSync(target), before);
});

test("ADR collisions require review and exclusions survive adoption, audit and upgrades", async t => {
  const { file, write, read, report, run, config } = setup(t);
  mkdirSync(file("docs/adr"), { recursive: true });
  write("docs/adr/0002-storage.md", "old decision");
  write("docs/adr/0003-caching.md", "another decision");
  const args = ["adopt", "--modules", "decisions", "--config", config];
  const preview = await report(...args);
  assert.equal(preview.violations.length, 2);
  await assert.rejects(run(...args, "--apply"), /ADR number/);
  assert.ok(!existsSync(file(PROVENANCE)));
  const paths = preview.create.filter(n => /adr\/000[23]-/.test(n));
  assert.equal(paths.length, 2);
  const exclusions = [...paths, "docs/README.md"];
  await assert.rejects(run(...args, "--exclude", "docs/*", "--apply"), /exact path/);
  await report(...args, ...exclusions.flatMap(n => ["--exclude", n]), "--apply");
  const snapshot = read(PROVENANCE);
  assert.deepEqual(JSON.parse(snapshot).adoption.excluded, exclusions);
  assert.equal((await report("audit")).code, 0);
  assert.equal((await run("upgrade", "--apply")).code, 0);
  assert.equal(read(PROVENANCE), snapshot);
  for (const name of exclusions) assert.ok(!existsSync(file(name)));
  for (const page of ["docs/ENGINEERING.md", "docs/adr/README.md"]) {
    assert.doesNotMatch(read(page), /000[23]-/);
    assert.match(read(page), /0001-/);
  }
  assert.equal(read("docs/adr/0002-storage.md"), "old decision");
});

test("alternative hooks prevent duplicate setup before any write", async t => {
  const { file, write, run, config, report } = setup(t);
  mkdirSync(file(".husky"));
  write("lefthook.yml", "pre-commit:");
  write("package.json", JSON.stringify({ devDependencies: { "simple-git-hooks": "1" } }));
  const inspection = await report("inspect");
  assert.deepEqual(inspection.hookManagers, ["simple-git-hooks", "husky", "lefthook"]);
  const args = ["adopt", "--modules", "hooks", "--config", config];
  await assert.rejects(run(...args, "--apply"), /hook manager/);
  assert.ok(!existsSync(file(".githooks")));
  const skip = (await report(...args)).create.filter(n => n.startsWith(".githooks/") || n === "scripts/setup-hooks.sh");
  await report(...args, ...skip.flatMap(n => ["--exclude", n]), "--apply");
  await run("upgrade", "--apply");
  assert.ok(existsSync(file("scripts/check-commit-messages.sh")));
  assert.ok(!existsSync(file(".githooks")));
});

test("required answers block writes and audit reports all effective deviations", async t => {
  const { target, run, start, config, preset, publish, report } = setup(t);
  publish("1.0.1", { policies: { required: { header_max: 90, codeql: true }, recommended: { nix: true } } });
  const result = await report("audit", "--preset", preset, "--config", config);
  assert.equal(result.code, 1);
  assert.ok(result.violations.includes("required header_max = 90, got 80"));
  assert.ok(result.violations.includes("required codeql = true, got false"));
  assert.ok(result.notes.includes("recommended nix = true, got false"));
  await assert.rejects(start("--apply"), /required header_max/);
  await assert.rejects(run("init", "--config", config, "--preset", preset), /required header_max/);
  assert.deepEqual(readdirSync(target), []);
});

test("advisory answers survive offline and stricter upgrades fail before writing", async t => {
  const { run, start, publish, report, read } = setup(t);
  publish("1.0.1", { policies: { recommended: { header_max: 90 }, required: { default_branch: "main" } } });
  await start("--apply");
  const before = read(PROVENANCE);
  publish("1.0.2", { policies: { required: { header_max: 90 } } });
  const result = await report("audit");
  assert.equal(result.code, 0);
  assert.ok(result.notes.includes("recommended header_max = 90, got 80"));
  await assert.rejects(run("upgrade", "--preset-only", "--apply"), /required header_max/);
  assert.equal(read(PROVENANCE), before);
});

test("policy validation rejects typos, invalid types and contradictions", async t => {
  const { start, publish } = setup(t);
  for (const policies of [null, { optional: {} }, { required: { unknown: true } },
    { required: { nix: "false" } }, { required: { header_max: 100 } },
    { required: { nix: true }, recommended: { nix: true } }]) {
    publish("1.0.1", { policies });
    await assert.rejects(start(), /preset|policy|Policy/);
  }
});

test("adoption keeps a preset profile across offline audit and refresh without copying siblings", async t => {
  const { publish, start, read, report, run } = setup(t);
  const profiles = { internal: { instructions: "Internal only" }, web: {
    defaults: { body_max: 110 }, instructions: "Browser tests", skills: { recommended: ["pdf"] },
  } };
  publish("1.0.0", { profiles });
  await start("--preset-profile", "web", "--apply");
  const saved = JSON.parse(read(PROVENANCE));
  assert.equal(saved.preset.profile, "web");
  assert.equal(saved.answers.profile, "other");
  assert.equal(saved.answers.body_max, 110);
  assert.doesNotMatch(read(PROVENANCE), /Internal only/);
  assert.match(read("AGENTS.md"), /Review 1.0.0[\s\S]*Browser tests/);
  publish("1.0.1", { profiles });
  await run("upgrade", "--preset-only", "--apply");
  const audit = await report("audit");
  assert.equal(audit.presetProfile, "web");
  assert.equal(audit.version, "1.0.1");
  assert.ok(audit.recommended.includes("pdf"));
  const before = read(PROVENANCE);
  publish("1.0.2");
  await assert.rejects(run("upgrade", "--preset-only", "--apply"), /Unknown preset profile/);
  assert.equal(read(PROVENANCE), before);
});

test("profile selection covers preflight, skill checks, init and explicit switching", async t => {
  const { publish, run, preset, config, read, report } = setup(t);
  publish("1.0.0", { profiles: { web: { skills: { required: ["pdf"] } }, api: { instructions: "API only" } } });
  const args = ["--preset", preset, "--preset-profile", "web"];
  assert.equal((await report("audit", ...args)).presetProfile, "web");
  assert.equal((await run("skills", "check", ...args)).code, 1);
  await run("init", "--config", config, ...args);
  assert.equal(JSON.parse(read(PROVENANCE)).preset.profile, "web");
  await run("preset", "switch", preset, "--preset-profile", "api", "--apply");
  assert.equal(JSON.parse(read(PROVENANCE)).preset.profile, "api");
  assert.match(read("AGENTS.md"), /API only/);
});

test("reject unknown profiles, invalid siblings and weakened base requirements", async t => {
  const { publish, start, run } = setup(t);
  await assert.rejects(start("--preset-profile", "missing"), /Unknown preset profile/);
  await assert.rejects(run("audit", "--preset-profile", "web"), /Use --preset-profile/);
  for (const layer of [{ profiles: {} }, { skills: { forbidden: ["pdf"] } },
    { policies: { required: { nix: false } } }, { defaults: { nix: false } }]) {
    publish("1.0.0", { skills: { required: ["pdf"] }, policies: { required: { nix: true } }, profiles: { web: layer } });
    await assert.rejects(start(), /Invalid foundation.json/);
  }
});

test("profile preview replaces selected pages and base init omits all profiles", async t => {
  const { preset, config, run, publish, read } = setup(t);
  publish("1.0.0", { templates: { "SUPPORT.md": "Shared help" },
    profiles: { web: { templates: { "SUPPORT.md": "Browser help" } } } });
  const lines = [];
  await main(["preset", "preview", "--target", preset, "--preset-profile", "web"], line => lines.push(line));
  assert.match(lines.join("\\n"), /Browser help/);
  await run("init", "--preset", preset, "--config", config);
  assert.match(read("SUPPORT.md"), /Shared help/);
  assert.doesNotMatch(read(PROVENANCE), /Browser help/);
});

test("major refresh needs exact approval and cannot silently move an existing project to the base", async t => {
  const { publish, run, start, read } = setup(t);
  publish("1.2.0");
  await start("--apply");
  const before = read(PROVENANCE);
  publish("2.0.0", { profiles: { internal: {} } });
  const args = ["upgrade", "--preset-only"];
  assert.match((await run(...args)).lines.join(" "), /Major preset change.*--accept-major 2.0.0/);
  await assert.rejects(run(...args, "--apply"), /Major preset change/);
  await assert.rejects(run(...args, "--apply", "--accept-major", "2.0.1"), /match/);
  assert.equal(read(PROVENANCE), before);
  await run(...args, "--accept-major", "2.0.0", "--apply");
  const migrated = read(PROVENANCE);
  assert.equal((await run(...args, "--accept-major", "2.0.0", "--apply")).code, 0);
  await assert.rejects(run(...args, "--accept-major", "2.0.1", "--apply"), /match/);
  assert.equal(read(PROVENANCE), migrated);
  assert.equal(JSON.parse(read(PROVENANCE)).preset.data.version, "2.0.0");
});

test("required profiles protect 1.x migration and pending internal proposals block public switch", async t => {
  const { publish, run, read, write, preset, config, file, report } = setup(t);
  const page = "docs/README.md";
  publish("1.2.0", { templates: { [page]: "Original" } });
  await run("init", "--preset", preset, "--config", config);
  write(page, "Local edits");
  const before = read(PROVENANCE);
  publish("2.0.0", { profile_required: true, profiles: {
    internal: { templates: { [page]: "Internal text" }, skills: { recommended: ["ponytail"] } },
    opensource: { templates: { [page]: "Public text" } },
  } });
  await assert.rejects(run("upgrade", "--preset-only", "--apply"), /Profile required.*internal.*opensource/);
  await assert.rejects(run("preset", "switch", preset, "--apply"), /Profile required/);
  const change = ["preset", "switch", preset, "--preset-profile"];
  await assert.rejects(run(...change, "internal", "--apply"), /Major preset/);
  assert.equal(read(PROVENANCE), before);
  await run(...change, "internal", "--apply", "--accept-major", "2.0.0");
  const proposal = page + ".upstream";
  assert.match(read(proposal), /Internal text/);
  const internal = read(PROVENANCE);
  assert.equal((await run(...change, "internal", "--apply", "--accept-major", "2.0.0")).code, 1, "pending proposal still needs review");
  assert.equal(read(PROVENANCE), internal);
  await assert.rejects(run(...change, "opensource", "--apply", "--accept-major", "2.0.0"), /match/);
  await assert.rejects(run(...change, "opensource", "--apply"), /Resolve docs.*upstream/);
  assert.equal(read(PROVENANCE), internal);
  assert.equal(read(page), "Local edits");
  assert.match(read(proposal), /Internal text/);
  rmSync(file(proposal));
  mkdirSync(file(".agents/skills/ponytail"), { recursive: true });
  write(".agents/skills/ponytail/SKILL.md", "Project copy");
  const catalog = JSON.parse(readFileSync(new URL("../skills/project-foundation/assets/catalog.json", import.meta.url)));
  const { source, ref } = catalog.skills.ponytail;
  const lock = JSON.stringify({ skills: { ponytail: { source, commit: ref } } });
  write("skills-lock.json", lock);
  const result = await run(...change, "opensource", "--apply");
  assert.match(result.lines.join(" "), /Review optional skill ponytail/);
  assert.match(read(proposal), /Public text/);
  assert.equal(read(page), "Local edits");
  assert.doesNotMatch(read(PROVENANCE), /Internal text/);
  write(page, read(proposal));
  rmSync(file(proposal));
  await run("upgrade", "--apply");
  const after = read(PROVENANCE);
  await run(...change, "opensource", "--apply");
  assert.equal(read(PROVENANCE), after);
  const audit = await report("audit");
  assert.equal(audit.presetProfile, "opensource");
  assert.ok(audit.notes.some(n => n.includes("personal directory")));
  assert.ok(audit.notes.some(n => n.includes("Review optional skill ponytail")));
  assert.equal(read("skills-lock.json"), lock);
  assert.equal(read(".agents/skills/ponytail/SKILL.md"), "Project copy");
  const check = await run("skills", "check");
  assert.equal(check.code, 0, check.lines.join(" "));
  assert.match(check.lines.join(" "), /Review optional skill ponytail/);
});

test("validate required profiles and distinguish unsupported CodeQL from disabled CodeQL", async t => {
  const { publish, start, preset, report, config, run } = setup(t);
  for (const profile_required of [true, "yes"]) {
    publish("1.2.0", { profile_required });
    await assert.rejects(start(), /profile_required/);
  }
  publish("1.2.0", { profile_required: true, profiles: { public: {
    defaults: { codeql: true }, policies: { recommended: { codeql: true } },
  } } });
  await main(["preset", "validate", "--target", preset], () => {});
  await assert.rejects(run("init", "--config", config, "--preset", preset), /Profile required/);
  const args = ["audit", "--preset", preset, "--preset-profile", "public", "--config", config];
  const unsupported = await report(...args);
  assert.equal(unsupported.effectiveCodeql, false);
  assert.match(unsupported.notes.join(" "), /CodeQL not applicable/);
  assert.doesNotMatch(unsupported.notes.join(" "), /recommended codeql/);
  const node = { ...JSON.parse(readFileSync(config)), profile: "node", codeql: false };
  writeFileSync(config, JSON.stringify(node));
  assert.match((await report(...args)).notes.join(" "), /recommended codeql/);
  writeFileSync(config, JSON.stringify({ ...node, codeql: true }));
  assert.equal((await report(...args)).effectiveCodeql, true);
});

test("switch keeps local text but drops old private merge bases and warns about GitHub metadata offline", async t => {
  const { preset, config, publish, run, read, write, report } = setup(t);
  publish("1.0.0", { profiles: {
    staff: { templates: { "SECURITY.md": "Private marker" } },
    public: { templates: { "SECURITY.md": "Report privately" } },
  } });
  await run("init", "--preset", preset, "--preset-profile", "staff", "--config", config);
  write("SECURITY.md", "Local private copy");
  await run("preset", "switch", preset, "--preset-profile", "public", "--apply");
  assert.equal(read("SECURITY.md"), "Local private copy");
  assert.doesNotMatch(read(PROVENANCE), /Private marker/);
  const saved = JSON.parse(read(PROVENANCE));
  saved.preset.source = "github:private/team";
  write(PROVENANCE, JSON.stringify(saved));
  const audit = await report("audit");
  assert.ok(audit.notes.some(n => n.includes("private repository")));
  assert.ok(audit.violations.some(n => n.includes("Pending merge SECURITY.md")));
});

test("repeat an approved profile migration only for the identical snapshot", async t => {
  const { publish, run, start, read, preset } = setup(t);
  await start("--apply");
  const profiles = { internal: { instructions: "Team rules" } };
  publish("2.0.0", { profiles });
  const migrate = () => run("preset", "switch", preset, "--preset-profile", "internal", "--accept-major", "2.0.0", "--apply");
  assert.equal((await migrate()).code, 0);
  const saved = [read(PROVENANCE), read("AGENTS.md")];
  assert.equal((await migrate()).code, 0);
  publish("2.0.0", { profiles, instructions: "Changed after approval" });
  await assert.rejects(migrate(), /must match/);
  assert.deepEqual([read(PROVENANCE), read("AGENTS.md")], saved);
});

test("audit explains customized files separately from optional recommendations", async t => {
  const { run, config, preset, publish, write } = setup(t);
  publish("1.0.0", { skills: { recommended: ["pdf"] } });
  await run("init", "--config", config, "--preset", preset);
  assert.equal((await run("audit")).code, 0);
  write("AGENTS.md", "Project conventions");
  const { code, lines } = await run("audit");
  assert.equal(code, 1);
  assert.ok(lines.includes("Exit 1: 1 file to review"));
  assert.ok(lines.some(line => line.includes("do not affect the exit code")));
});
