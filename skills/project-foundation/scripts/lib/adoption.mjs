// Adoption is additive. Only newly created files enter the upgrade ledger.
import { readdirSync, lstatSync, mkdirSync, readlinkSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { UserError, readJson } from "./answers.mjs";
import { inventory } from "./catalog.mjs";
import { draftAnswers, inspectRepository } from "./inspect.mjs";
import { disclosureNotes, checkPolicies, refresh, selectPreset } from "./presets.mjs";
import { safePath } from "./project-skills.mjs";

const fail = message => { throw new UserError(message); };
const stat = file => lstatSync(file, { throwIfNoEntry: false });
const json = value => JSON.stringify(value, null, 2);

export function destination(target, name, allowLeafLink = false) {
  if (path.isAbsolute(name) || name.includes("\\") || name.split("/").some(part =>
    !part || part === "." || part === ".." || part.toLowerCase() === ".git")) fail("Unsafe destination " + name);
  if (allowLeafLink) {
    safePath(target, path.posix.dirname(name));
    const leaf = path.join(target, name);
    if (stat(leaf)?.isSymbolicLink()) return leaf;
  }
  const dest = safePath(target, name);
  if (stat(dest) && !stat(dest).isFile()) fail("Expected a regular file at " + name);
  return dest;
}

function apply(target, ledger, previous, next, additions) {
  const temp = ledger + "." + randomUUID();
  const written = [];
  try {
    for (const file of additions) {
      const dest = destination(target, file.dest);
      mkdirSync(path.dirname(dest), { recursive: true });
      writeFileSync(dest, file.text, { flag: "wx", mode: file.exec ? 0o755 : 0o644 });
      written.push(dest);
    }
    const text = json(next) + "\n";
    if (previous) {
      writeFileSync(temp, text, { flag: "wx" });
      renameSync(temp, ledger);
    } else writeFileSync(ledger, text, { flag: "wx" });
  } catch (error) {
    for (const file of written.reverse()) unlinkSync(file);
    if (stat(temp)) unlinkSync(temp);
    throw error;
  }
}

function options(command, values, positional) {
  const allowed = command === "audit" ? ["check-remote", "preset", "preset-profile", "config", "modules"] :
    ["config", "modules", "preset", "preset-profile", "accept", "exclude", "apply", "dry-run"];
  if (positional.length || Object.keys(values).some(key => !["target", "json", ...allowed].includes(key))) fail("Invalid options for " + command);
  if (values.apply && values["dry-run"]) fail("Choose preview or --apply");
}

function exceptions(entries = []) {
  const reasons = new Map();
  for (const pair of entries) {
    const i = pair.indexOf("=");
    const reason = pair.slice(i + 1).trim();
    if (i < 1 || !reason || /[\r\n]/.test(reason)) fail("Use --accept path=reason");
    reasons.set(pair.slice(0, i), reason);
  }
  return reasons;
}

// Keep excluded seed decisions out of generated indexes as well as the write plan.
export function filterAdopted(files, excluded = []) {
  if (!excluded.length) return files;
  const seeds = excluded.filter(name => /^docs\/adr\/\d+-/.test(name)).map(name => path.basename(name));
  return files.filter(file => !excluded.includes(file.dest)).map(file => {
    if (!seeds.length || !["docs/ENGINEERING.md", "docs/adr/README.md"].includes(file.dest)) return file;
    const text = file.text.split("\n").filter(line => !seeds.some(seed =>
      line.includes("](" + seed + ")") || line.includes("](adr/" + seed + ")"))).join("\n");
    return { ...file, text };
  });
}

export function collisions(target, files) {
  const issues = [];
  const seeds = files.filter(f => /^docs\/adr\/\d+-/.test(f.dest));
  if (!seeds.length) return issues;
  const dir = safePath(target, "docs/adr");
  if (!stat(dir)?.isDirectory()) return issues;
  const existing = readdirSync(dir).sort();
  for (const { dest } of seeds) {
    const name = path.basename(dest);
    const id = parseInt(name, 10);
    const other = existing.find(item => item !== name && /^\d+[-_. ].*\.md$/i.test(item) && parseInt(item, 10) === id);
    if (other) issues.push("ADR number already used by " + other + ". Review or use --exclude " + dest);
  }
  return issues;
}

export function adoption(command, values, positional, out, engine) {
  options(command, values, positional);
  const audit = command === "audit";
  const target = path.resolve(values.target ?? ".");
  if (!stat(target)?.isDirectory()) fail("Choose an existing repository directory");
  const ledger = destination(target, engine.PROVENANCE);
  const prior = stat(ledger) ? readJson(ledger) : null;
  const preflight = audit && !prior;
  if (preflight && !values.preset) fail("No Foundation record. Use audit --preset <source> or preview adopt first.");
  if (audit && prior && (values.config || values.preset || values.modules)) fail("Audit uses the recorded preset, modules and configuration");
  if (!audit && prior && !prior.adoption) fail("Already initialized. Use audit or upgrade.");
  if (prior && values.config) {
    const supplied = { license: "", ...readJson(values.config) };
    const { today, year, ...saved } = prior.overrides ?? prior.answers;
    if (!isDeepStrictEqual(supplied, saved)) fail("Use upgrade to change the recorded configuration");
  }
  if (prior && values.preset && !isDeepStrictEqual(selectPreset(values.preset, values["preset-profile"]), prior.preset)) {
    fail("Use preset switch to change the recorded preset");
  }
  if (values.apply && (!values.modules || (!prior && !values.config))) fail("First adoption needs --config and --modules. Later writes need --modules.");
  const preset = prior?.preset ?? (values.preset ? selectPreset(values.preset, values["preset-profile"]) : undefined);
  const hints = audit && prior ? null : inspectRepository(target);
  const inferred = !prior && !values.config;
  const config = prior?.overrides ?? prior?.answers ?? (inferred ? {
    project_name: "Preview", project_slug: "preview", description: "Preview", owner: "preview", repo: "preview",
    profile: hints.stacks.length === 1 ? hints.stacks[0].profile : "other",
  } : readJson(values.config));
  // Adding a license to an established project requires a deliberate choice.
  if (!prior && !Object.hasOwn(config, "license")) config.license = "";
  const answers = prior?.answers ?? { ...preset?.data.defaults, ...config };
  const { root, files, components } = engine.plan(answers, null, preset);
  const available = [...new Set(files.map(f => f.module))];
  const selected = values.modules?.split(",") ?? prior?.modules ?? available;
  if (!audit || preflight) for (const name of selected) if (!available.includes(name)) fail("Unknown or disabled module: " + name);
  const modules = [...new Set([...(prior?.modules ?? []), ...selected])];
  // init supports explicitly selected optional modules, including those disabled by default.
  const candidates = audit && prior && !prior.adoption && prior.modules
    ? engine.plan(answers, new Set(modules), preset).files : files.filter(f => modules.includes(f.module));
  const excluded = new Set(prior?.adoption?.excluded ?? []);
  for (const name of values.exclude ?? []) {
    if (excluded.has(name)) continue;
    const file = candidates.find(f => f.dest === name);
    if (!file || prior?.modules.includes(file.module)) fail("Exclude an exact path in a newly selected module: " + name);
    excluded.add(name);
  }
  const scoped = filterAdopted(candidates, [...excluded]);
  const reasons = exceptions(values.accept);
  const accepted = { ...prior?.adoption?.accepted };
  const preserved = new Set(prior?.adoption?.preserved ?? []);
  const hashes = { ...prior?.files };
  const bases = { ...prior?.markdownBases };
  const additions = [];
  const report = { modules, excluded: [...excluded], preflight, presetProfile: preset?.profile ?? null, provisional: inferred, preset: preset?.data.name ?? null, version: preset?.data.version ?? null,
    checks: hints?.checks ?? [], quality: root.quality_cmd ? "configured" : "unset", create: [], preserve: [], match: [], review: [], missing: [], accepted: [],
    required: [], recommended: [], violations: [], overrides: [], notes: [] };
  const policies = checkPolicies(preset?.data, root, components);
  report.notes.push(...disclosureNotes(preset));
  report.effectiveCodeql = root.codeql;
  report.violations.push(...policies.required);
  report.notes.push(...policies.recommended);
  if (modules.some(name => ["hooks", "ci"].includes(name)) && components.some(c => !c.quality_cmd)) {
    report.notes.push("Quality command missing. Configure quality_cmd before relying on generated checks.");
  }
  if (inferred) {
    report.suggestedAnswers = draftAnswers(target, hints);
    report.notes.push("Provisional paths only. Complete inspect --answers and supply --config for an accurate comparison.");
  }
  if (preset && !prior) {
    report.notes.push("Adoption saves the entire effective preset snapshot and source in .project-foundation.json. Review disclosure before committing.");
    if (path.isAbsolute(preset.source)) report.notes.push("Local preset path is absolute and specific to this machine.");
  }
  if (hints?.hookManagers.length) report.notes.push("Review existing hook managers: " + hints.hookManagers.join(", "));
  report.violations.push(...collisions(target, scoped));
  if (modules.includes("community") && !root.license_mit) report.notes.push("License creation skipped. Set license to MIT explicitly to generate its text.");
  if (hints?.checks.length) report.notes.push("Check candidates only. Set quality_cmd in the answers file to reuse a trusted command.");
  const pending = Object.keys(prior?.pendingPresetFiles ?? {});
  if (!audit && prior && (pending.length || prior.templatesHash !== engine.templatesHash())) fail("Finish upgrade before extending adoption");
  for (const file of scoped) {
    const name = file.dest;
    const dest = destination(target, name, true);
    const linked = stat(dest)?.isSymbolicLink();
    const expected = engine.sha256(file.text);
    const known = prior?.modules?.includes(file.module);
    if (!stat(dest)) {
      if (audit || known) report.missing.push(name);
      else {
        additions.push(file);
        report.create.push(name);
        if (!file.merge) hashes[name] = expected;
        if (name.endsWith(".md")) bases[name] = file.text;
      }
      continue;
    }
    if (linked) report.notes.push("Link only, target contents unchecked: " + name);
    const local = linked ? Buffer.from("link\0" + readlinkSync(dest)) : readFileSync(dest);
    const actual = engine.sha256(local);
    if (!audit && !known) preserved.add(name);
    if (preserved.has(name)) report.preserve.push(name);
    const same = !linked && (file.merge && !preserved.has(name)
      ? engine.includesMerge(local.toString(), file) : actual === expected);
    if (same) report.match.push(name);
    else {
      if (reasons.has(name)) {
        accepted[name] = { actual, expected, reason: reasons.get(name) };
        reasons.delete(name);
      }
      const waiver = accepted[name];
      if (waiver?.actual === actual && waiver.expected === expected) report.accepted.push({ path: name, reason: waiver.reason });
      else report.review.push(name);
    }
  }
  if (reasons.size) fail("Only differing files in scope can be accepted: " + [...reasons.keys()].join(", "));
  const missingPaths = [...report.create, ...report.missing];
  if (hints?.hookManagers.length && missingPaths.some(name => name.startsWith(".githooks/") || name === "scripts/setup-hooks.sh")) {
    report.violations.push("Existing hook manager detected. Omit hooks or exclude competing hook files and setup script.");
  }
  const { items, violations, review } = inventory(target, preset, root.install_foundation ?? root.skill_in_repo);
  report.notes.push(...review);
  if (items.some(item => item.id === "project-foundation" && !item.present)) {
    report.notes.push(root.install_foundation ? "No project copy of Foundation. Preview skills sync." :
      "No project copy of Foundation. Preview skills add project-foundation separately.");
  }
  report.violations.push(...violations.map(id => "Forbidden skill " + id));
  for (const item of items) {
    if (item.policy === "required" && item.state !== "installed") report.required.push(item.id + " (" + item.state + ")");
    if (item.policy === "recommended" && item.state !== "installed") report.recommended.push(item.id);
    if (item.state === "source changed") report.violations.push("Changed skill source " + item.id);
  }
  for (const [key, value] of Object.entries(preset?.data.defaults ?? {})) {
    if (answers[key] !== value) report.overrides.push(key);
  }
  if (missingPaths.includes(".github/workflows/ci.yml")) {
    for (const script of ["scripts/check-commit-messages.sh", "scripts/conventional-commit-check.sh"]) {
      if (!missingPaths.includes(script) && !stat(destination(target, script))) report.violations.push("CI needs hooks module or " + script);
    }
  }
  if (audit) {
    if (prior?.adoption) {
      for (const name of modules) if (!available.includes(name)) report.notes.push("Disabled module " + name);
    }
    if (prior && prior.templatesHash !== engine.templatesHash()) report.violations.push("Core templates changed");
    for (const file of pending) report.violations.push("Pending merge " + file);
    if (values["check-remote"]) {
      const latest = refresh(preset);
      if (JSON.stringify(latest) !== JSON.stringify(preset)) report.violations.push("Preset update available " + latest.data.version);
    } else if (preset) report.notes.push("Preset freshness unchecked. Use audit --check-remote.");
  } else {
    if (values.apply) {
      if (report.violations.length) fail(report.violations.join(", "));
      const next = {
        ...(prior ?? { skill: "project-foundation", version: engine.skillVersion(), sourceSha: engine.skillSourceSha(),
          templatesHash: engine.templatesHash(), generatedAt: new Date().toISOString(),
          answers: { today: root.today, year: root.year, ...answers }, ...(preset && { preset, overrides: config }) }),
        modules, files: hashes, markdownBases: bases, adoption: { preserved: [...preserved], accepted, ...(excluded.size && { excluded: [...excluded] }) },
      };
      if (additions.length || JSON.stringify(next) !== JSON.stringify(prior)) apply(target, ledger, prior, next, additions);
    }
  }
  const drift = Number(inferred) + report.review.length + report.missing.length + report.required.length + report.violations.length;
  report.result = audit ? (drift ? "review" : "clean") : values.apply ? "applied" : "preview";
  if (values.json) out(json(report));
  else {
    out(command + " " + report.result + (preset ? " · " + report.preset + "@" + report.version + (preset.profile ? "#" + preset.profile : "") : ""));
    if (preflight) out("Pre-adoption comparison only. No Foundation record.");
    out("Quality command " + report.quality);
    if (audit && drift) out("Exit 1: " + [inferred && "provisional comparison", report.review.length && report.review.length + (report.review.length === 1 ? " file to review" : " files to review"),
      report.missing.length && report.missing.length + " missing files", report.required.length && report.required.length + " required skills",
      report.violations.length && report.violations.length + " violations"].filter(Boolean).join(", "));
    if (audit && report.recommended.length) out("Missing recommendations alone do not affect the exit code.");
    for (const [key, entries] of Object.entries(report)) {
      if (Array.isArray(entries) && entries.length) out(key + "  " + entries.map(e => typeof e === "string" ? e : e.path + " (" + e.reason + ")").join(", "));
    }
  }
  return audit && drift ? 1 : 0;
}
