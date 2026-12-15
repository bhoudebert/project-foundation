// One data-only preset. Never check out remote files or load modules from a preset.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { checkDestination, inspectRepository } from "./inspect.mjs";
import { resolveCatalog } from "./catalog.mjs";
import { parseRemote } from "./interview.mjs";
import { UserError, readJson } from "./answers.mjs";

const version = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const identifier = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,80}$/;
const github = /^github:([\w-]+\/[\w.-]+)$/;
const flags = ["release_please", "codeql", "dependabot", "spec_driven", "no_attribution", "nix", "agent_opens_prs", "skill_in_repo"];
const licenseId = value => typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9.+-]{0,79}$/.test(value);
const limits = ["header_max", "body_max"];
const pages = ["SECURITY.md", "CONTRIBUTING.md", "SUPPORT.md", "docs/README.md", ".github/pull_request_template.md"];
const fail = message => { throw new UserError(message); };
const object = value => value && typeof value === "object" && !Array.isArray(value);
const json = data => JSON.stringify(data, null, 2) + "\n";
const file = "foundation.json";

function validateFields(fields, label) {
  for (const [key, value] of Object.entries(fields)) {
    if (label === "default" && key === "install_foundation" && typeof value === "boolean") continue;
    if (label === "default" && key === "license" && licenseId(value)) continue;
    if (flags.includes(key) && typeof value === "boolean") continue;
    if (limits.includes(key) && Number.isSafeInteger(value) && value > 0) continue;
    if (key === "default_branch" && typeof value === "string" && /^[a-zA-Z0-9][\w/-]*$/.test(value)) continue;
    fail("Unknown or invalid preset " + label + ": " + key);
  }
}

export function disclosureNotes(preset) {
  if (!preset) return [];
  return [
    path.isAbsolute(preset.source ?? "")
      ? "Disclosure: local preset source may expose a personal directory."
      : "Disclosure: preset source may identify a private repository.",
    "Review preset name, effective content, Markdown bases, local edits, proposals and Git history before publishing.",
  ];
}

export function checkPolicies(data, root, components) {
  const result = { required: [], recommended: [] };
  for (const level of Object.keys(result)) {
    for (const [key, expected] of Object.entries(data?.policies?.[level] ?? {})) {
      if (level === "recommended" && key === "codeql" && expected && !components.some(c => c.codeql_language)) {
        result.recommended.push("CodeQL not applicable: no supported component.");
        continue;
      }
      if (root[key] !== expected) result[level].push(
        level + " " + key + " = " + JSON.stringify(expected) + ", got " + JSON.stringify(root[key]),
      );
    }
  }
  return result;
}

function effective(data, profile) {
  const { profiles = {}, profile_required, ...base } = data;
  if (profile === undefined && profile_required) {
    fail("Profile required. Use preset switch <source> for existing projects or select --preset-profile from: " + Object.keys(profiles).join(", "));
  }
  if (profile === undefined) return base;
  if (!Object.hasOwn(profiles, profile)) fail("Unknown preset profile: " + profile + ". Available: " + Object.keys(profiles).join(", "));
  const layer = profiles[profile];
  if (!identifier.test(profile) || !object(layer)) fail("Invalid preset profile: " + profile);
  for (const key of Object.keys(layer)) {
    if (!["defaults", "templates", "instructions", "skills", "policies"].includes(key)) fail("Invalid profile field: " + key);
  }
  validate({ name: base.name, version: base.version, defaults: {}, catalog: base.catalog, ...layer });
  const result = { ...base, defaults: { ...base.defaults, ...layer.defaults } };
  if (layer.templates) result.templates = { ...base.templates, ...layer.templates };
  if (layer.instructions) result.instructions = [base.instructions, layer.instructions].filter(Boolean).join("\n\n");
  if (layer.skills) {
    result.skills = { ...base.skills };
    for (const [level, ids] of Object.entries(layer.skills)) {
      result.skills[level] = [...new Set([...(base.skills?.[level] ?? []), ...ids])];
    }
  }
  if (layer.policies) {
    result.policies = { ...base.policies };
    for (const [level, fields] of Object.entries(layer.policies)) {
      const inherited = base.policies?.[level] ?? {};
      for (const key of Object.keys(fields)) {
        if (Object.hasOwn(inherited, key) && inherited[key] !== fields[key]) fail("Conflicting profile policy: " + key);
      }
      result.policies[level] = { ...inherited, ...fields };
    }
  }
  return validate(result);
}

export function validate(data) {
  if (!object(data) || typeof data.name !== "string" || !identifier.test(data.name) ||
      typeof data.version !== "string" || !version.test(data.version)) fail("Expected a preset name and version X.Y.Z");
  for (const key of Object.keys(data)) {
    if (!["name", "version", "defaults", "instructions", "templates", "catalog", "skills", "policies", "profiles", "profile_required"].includes(key)) fail("Unknown preset key: " + key);
  }
  if (!object(data.defaults) || !object(data.templates ?? {}) || typeof (data.instructions ?? "") !== "string") fail("Invalid preset fields");
  validateFields(data.defaults, "default");
  if (Object.hasOwn(data, "policies") && !object(data.policies)) fail("Invalid preset policies");
  for (const [level, fields] of Object.entries(data.policies ?? {})) {
    if (!["required", "recommended"].includes(level) || !object(fields)) fail("Invalid preset policy level: " + level);
    validateFields(fields, level);
    for (const key of Object.keys(fields)) {
      if (level === "recommended" && Object.hasOwn(data.policies.required ?? {}, key)) fail("Duplicate policy: " + key);
      if (Object.hasOwn(data.defaults, key) && data.defaults[key] !== fields[key]) fail("Policy contradicts preset default: " + key);
    }
  }
  for (const [dest, text] of Object.entries(data.templates ?? {})) {
    if (!pages.includes(dest) || typeof text !== "string" || !text.trim()) fail("Invalid preset template: " + dest);
  }
  if (Object.hasOwn(data, "profile_required") && typeof data.profile_required !== "boolean") fail("Expected boolean profile_required");
  if (data.profile_required && !Object.keys(data.profiles ?? {}).length) fail("profile_required needs named profiles");
  resolveCatalog(data);
  if (Object.hasOwn(data, "profiles")) {
    if (!object(data.profiles)) fail("Expected profiles object");
    for (const name of Object.keys(data.profiles)) effective(data, name);
  }
  return data;
}

function git(cwd, ...args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8", timeout: 60000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  if (result.status !== 0) fail("Preset git " + args[0] + " failed. Check source, Git access and release tags.");
  return result.stdout.trim();
}

function load(text) {
  try { return validate(JSON.parse(text)); }
  catch (error) { fail("Invalid foundation.json: " + error.message); }
}

function registry() {
  const location = path.join(process.env.PROJECT_FOUNDATION_HOME || path.join(homedir(), ".config/project-foundation"), "presets.json");
  return { location, entries: existsSync(location) ? readJson(location) : {} };
}

export function suggestedPreset(target) {
  const { entries } = registry();
  if (!Object.keys(entries).some(key => key.startsWith("org."))) return;
  const remote = spawnSync("git", ["-C", target, "remote", "get-url", "origin"], { encoding: "utf8" });
  if (remote.status !== 0 || !/^(?:https:\/\/|(?:ssh:\/\/)?git@)github\.com[:/]/i.test(remote.stdout)) return;
  const { owner } = parseRemote(remote.stdout.trim());
  if (owner) return entries["org." + owner.toLowerCase()];
}

function canonical(source) {
  if (github.test(source)) return source;
  if (!source || (!source.startsWith(".") && !path.isAbsolute(source))) fail("Expected github:owner/repo or a local directory starting with . or /");
  return path.resolve(source);
}

// A tagged local repository follows the same resolution rules as GitHub.
// Untagged directories are useful when drafting a preset offline.
export function resolvePreset(source, requested, profile) {
  const remote = github.exec(source);
  if (!remote && !path.isAbsolute(source)) fail("Invalid recorded preset source");
  const scratch = remote && mkdtempSync(path.join(tmpdir(), "foundation-"));
  const cwd = scratch || source;
  try {
    if (remote) {
      git(cwd, "init", "--bare", "--quiet");
      git(cwd, "fetch", "--quiet", "--depth=1", "https://github.com/" + remote[1] + ".git", "refs/tags/v*:refs/tags/v*");
    }
    const tags = remote || existsSync(path.join(source, ".git"))
      ? git(cwd, "tag", "--list", "--sort=-version:refname", "v*").split("\n").filter(t => version.test(t.slice(1))) : [];
    const tag = requested ? "v" + requested : tags[0];
    if (tag && !tags.includes(tag)) fail("Unknown preset release " + tag);
    if (!tag && remote) fail("No stable vX.Y.Z release in " + source);
    if (!tag && !existsSync(path.join(source, file))) fail("Missing " + path.join(source, file));
    const commit = tag ? git(cwd, "rev-parse", tag + "^{commit}") : null;
    const data = load(tag ? git(cwd, "show", commit + ":" + file) : readFileSync(path.join(source, file), "utf8"));
    if (tag && tag !== "v" + data.version) fail("Preset version disagrees with " + tag);
    return { source, commit, ...(profile && { profile }), data: effective(data, profile) };
  } finally {
    if (scratch) rmSync(scratch, { recursive: true, force: true });
  }
}

export function selectPreset(spec, profile) {
  const match = spec.match(/@([0-9]+\.[0-9]+\.[0-9]+)$/);
  const key = match ? spec.slice(0, match.index) : spec;
  let source = key;
  if (identifier.test(key)) {
    const { entries } = registry();
    if (!Object.hasOwn(entries, key)) fail("Unknown preset alias: " + key);
    source = entries[key];
  }
  return resolvePreset(canonical(source), match?.[1], profile);
}

export function refresh(previous) {
  if (!previous) fail("No preset. Use preset switch <source> first.");
  const next = resolvePreset(previous.source, undefined, previous.profile);
  if (next.data.name !== previous.data.name) fail("Preset identity changed. Review with preset switch.");
  if (previous.data.version.localeCompare(next.data.version, "en", { numeric: true }) > 0) fail("Refusing downgrade. Use preset switch explicitly.");
  if (previous.commit && (!next.commit || (previous.data.version === next.data.version && previous.commit !== next.commit))) {
    fail("Preset release disappeared or moved. Review with preset switch.");
  }
  return next;
}

export const describe = p => p.data.name + "@" + p.data.version + (p.profile ? "#" + p.profile : "") + " (" + p.source + ", " + (p.commit || "working copy") + ")";

export async function manage(args, values, out, readProject, plan, asker) {
  const [action, name, source] = args;
  const dir = path.resolve(values.target ?? ".");
  const dest = path.join(dir, file);
  if (action === "list" || action === "add") {
    const { location, entries } = registry();
    if (action === "list") {
      for (const [alias, address] of Object.entries(entries)) out(alias + "  " + address);
      return 0;
    }
    if (!name || !identifier.test(name) || !source) fail("Use preset add <alias> <source>");
    if (values.org && !identifier.test(values.org)) fail("Invalid GitHub owner");
    const selected = resolvePreset(canonical(source));
    const key = values.org && "org." + values.org.toLowerCase();
    if (key && entries[key] && entries[key] !== selected.source) fail("Organization already configured");
    if (key) entries[key] = selected.source;
    if (values["dry-run"]) { out(describe(selected)); return 0; }
    if (Object.hasOwn(entries, name) && entries[name] !== selected.source) fail("Alias already in use");
    mkdirSync(path.dirname(location), { recursive: true });
    writeFileSync(location, json({ ...entries, [name]: selected.source }), { mode: 0o600 });
    out(name + " → " + describe(selected));
    return 0;
  }
  if (["init", "export", "extract"].includes(action)) {
    let data = { name: name ?? path.basename(dir), version: "1.0.0", defaults: {}, instructions: "", templates: {} };
    if (action === "extract") {
      if (args.length !== 2 || !values.from || !values.target ||
          Object.keys(values).some(key => !["target", "from", "apply", "dry-run"].includes(key))) {
        fail("Expected preset extract <name> --from <repository> --target <preset-directory> [--apply]");
      }
      const report = inspectRepository(values.from);
      checkDestination(values.from, dir);
      data.defaults = report.defaults;
      if (report.recommended.length) data.skills = { recommended: report.recommended };
    } else if (action === "export") {
      const { answers } = readProject(path.resolve(values.from ?? "."));
      for (const key of [...flags, ...limits, "default_branch", "install_foundation"]) {
        if (Object.hasOwn(answers, key)) data.defaults[key] = answers[key];
      }
      if (licenseId(answers.license)) data.defaults.license = answers.license;
    } else if (asker) {
      data.name = await asker.ask("Preset name?", data.name);
      data.defaults.default_branch = await asker.ask("Default branch?", "main");
      data.defaults.release_please = await asker.yesNo("Automate releases?", true);
      data.instructions = await asker.ask("Additional agent instructions?", "");
    }
    out(json(validate(data)));
    if (values["dry-run"] || (action !== "init" && !values.apply)) return 0;
    if (existsSync(dest)) fail("Refusing to overwrite " + dest);
    mkdirSync(dir, { recursive: true });
    writeFileSync(dest, json(data), { flag: "wx" });
    out("Created " + dest);
    return 0;
  }
  if (!["preview", "validate", "release"].includes(action)) fail("Expected preset init, extract, export, validate, preview, release, add, list or switch");
  if (!existsSync(dest)) fail("Missing " + dest);
  const raw = load(readFileSync(dest, "utf8"));
  if (raw.profiles) out("Profiles: " + Object.keys(raw.profiles).join(", "));
  const data = action === "preview" ? effective(raw, values["preset-profile"]) : raw;
  const config = values.config ? readJson(values.config) : { project_name: "Demo", project_slug: "demo", description: "Demo", owner: "example", repo: "demo", profile: "node" };
  if (action === "release" && name) {
    const index = ["major", "minor", "patch"].indexOf(name);
    if (index < 0) fail("Expected major, minor or patch");
    data.version = data.version.split(".").map((n, i) => i < index ? n : i === index ? Number(n) + 1 : 0).join(".");
  }
  let files;
  try {
    const preview = plan({ ...data.defaults, ...config }, null, { data });
    files = preview.files;
    if (action === "preview") {
      const checks = checkPolicies(data, preview.root, preview.components);
      for (const line of [...checks.required, ...checks.recommended]) out(line);
    }
  } catch (error) {
    fail("Preset validation failed: " + error.message);
  }
  out(data.name + "@" + data.version + " validated");
  if (action === "preview") {
    for (const item of resolveCatalog(data).entries.values()) out([item.id, item.origin, item.policy, item.source].join("  "));
    for (const entry of files) out(entry.dest);
    for (const entry of files) {
      if (entry.dest === "AGENTS.md" || data.templates?.[entry.dest]) out(entry.text);
    }
  }
  if (action !== "release") return 0;
  if (git(dir, "rev-parse", "--show-toplevel") !== dir || git(dir, "status", "--porcelain")) fail("Commit the preset in a clean Git repository at its root first");
  const tag = "v" + data.version;
  const previous = git(dir, "tag", "--merged", "HEAD", "--sort=-version:refname", "--list", "v*")
    .split("\n").find(t => version.test(t.slice(1)));
  if (git(dir, "tag", "--list", tag)) fail("Tag already exists: " + tag);
  git(dir, "ls-files", "--error-unmatch", file);
  const notes = git(dir, "log", "--format=- %s", previous ? previous + "..HEAD" : "HEAD", "--", file);
  if (notes) out(notes);
  out("Local release " + tag + " (use --apply to create, push the tag separately)");
  if (!values.apply) return 0;
  if (name) {
    if (["main", "master", ""].includes(git(dir, "branch", "--show-current"))) fail("Create a release branch before committing a version bump");
    writeFileSync(dest, json(data));
    git(dir, "commit", "-m", "chore(preset): release " + tag, "--", file);
  }
  git(dir, "tag", "-a", tag, "-m", tag + "\n\n" + notes, "HEAD");
  out("Created " + tag + " on the current commit. Other branches are unchanged.");
  return 0;
}
