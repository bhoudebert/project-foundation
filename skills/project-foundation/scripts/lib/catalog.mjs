// Inventory and policy resolve offline. Only an explicit add/sync --apply reaches the provider.
import { remoteRevision } from "./releases.mjs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { checkAgent, linkClaude, linkState, preflight, safePath, stageSkill } from "./project-skills.mjs";
import { ASSETS, UserError, readJson } from "./answers.mjs";

const bundled = readJson(path.join(ASSETS, "catalog.json"));
const fail = message => { throw new UserError(message); };
const validId = value => typeof value === "string" && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(value) && value !== "project-foundation";
const policyKeys = ["required", "recommended", "excluded", "forbidden"];
const object = value => value && typeof value === "object" && !Array.isArray(value);
function fields(value, allowed, label) {
  if (!object(value)) fail("Expected an object for " + label);
  for (const key of Object.keys(value)) if (!allowed.includes(key)) fail("Unknown " + label + " field: " + key);
}
function ids(list = []) {
  if (!Array.isArray(list) || !list.every(validId)) fail("Expected an array of skill IDs");
  return list;
}

function definition(id, spec) {
  fields(spec, ["source", "skill", "ref", "category", "description", "license", "tags", "provider"], id);
  if (!validId(id) || !validId(spec.skill) || typeof spec.source !== "string" ||
      !/^[a-zA-Z0-9][\w-]*\/[a-zA-Z0-9_][\w.-]*$/.test(spec.source)) fail("Invalid GitHub skill: " + id);
  if (spec.provider !== undefined && spec.provider !== "skills") fail("Unsupported provider for " + id);
  if (spec.ref !== undefined && (typeof spec.ref !== "string" || !/^[a-f0-9]{40}$/.test(spec.ref))) fail("Expected a full commit for " + id);
  for (const key of ["category", "description", "license"]) {
    if (key in spec && (typeof spec[key] !== "string" || /[\x00-\x1f]/.test(spec[key]))) fail("Invalid " + key);
  }
  ids(spec.tags);
}

export function resolveCatalog(preset = {}, project = {}) {
  fields(project, ["catalog", "skills"], "project");
  const entries = new Map();
  const policies = Object.fromEntries(policyKeys.map(key => [key, new Set()]));
  for (const [origin, layer] of [["Foundation", { catalog: bundled }], ["Preset", preset], ["Project", project]]) {
    const { catalog = {}, skills = {} } = layer;
    fields(catalog, ["mode", "exclude", "skills"], "catalog");
    fields(skills, policyKeys, "skills");
    const inherited = new Map(entries);
    if (catalog.mode === "replace") entries.clear();
    else if (catalog.mode !== undefined && catalog.mode !== "extend") fail("Expected catalog mode extend or replace");
    const removed = ids(catalog.exclude);
    for (const id of removed) entries.delete(id);
    if ("skills" in catalog && !object(catalog.skills)) fail("Expected catalog.skills object");
    for (const [id, spec] of Object.entries(catalog.skills ?? {})) {
      definition(id, spec);
      if (removed.includes(id)) fail("Cannot exclude and define " + id);
      const old = inherited.get(id);
      // Replace the entire definition so an old revision cannot follow a new source.
      if (old && policies.required.has(id) && (old.source !== spec.source || old.skill !== spec.skill || old.ref !== spec.ref))
        fail("Cannot redirect a required skill: " + id);
      entries.set(id, { ...spec, id, origin, overrides: old?.origin, provider: "skills" });
    }
    for (const key of policyKeys) for (const id of ids(skills[key])) {
      if ((key === "required" || key === "recommended") && !entries.has(id)) fail("Unknown " + key + " skill: " + id);
      policies[key].add(id);
    }
    for (const id of policies.required) {
      if (!entries.has(id) || policies.forbidden.has(id) || policies.excluded.has(id)) fail("Conflicting policy for required skill: " + id);
    }
  }
  for (const item of entries.values()) {
    item.policy = ["forbidden", "required", "excluded", "recommended"].find(key => policies[key].has(item.id)) ?? "available";
  }
  return { entries, forbidden: policies.forbidden };
}

function optional(file) {
  if (!existsSync(file)) return {};
  try {
    const data = readJson(file);
    if (object(data)) return data;
  } catch { /* Report the path without exposing contents. */ }
  fail("Invalid JSON object in " + file);
}

// skills-lock.json v2 hash. Refuse to replace links or a tree whose bytes differ from the lock.
function clean(dir, entry) {
  if (!entry?.computedHash) return false;
  const hash = createHash("sha256");
  const files = [];
  function walk(folder) {
    for (const item of readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, item.name);
      if (item.isDirectory()) walk(file);
      else if (item.isFile()) files.push(Buffer.from(path.relative(dir, file).split(path.sep).join("/")));
      else fail("Review linked skill content before replacement: " + file);
    }
  }
  walk(dir);
  for (const key of files.sort(Buffer.compare)) {
    const bytes = readFileSync(path.join(dir, key.toString()));
    const data = bytes.includes(0) ? bytes : Buffer.from(bytes.toString().replace(/\r\n/g, "\n"));
    hash.update(key).update("\0" + data.length + "\0").update(data);
  }
  return hash.digest("hex") === entry.computedHash;
}

const address = item => item.source + (item.ref ? "@" + item.ref : "");
const providerName = item => address(item) + "/" + item.skill;
function inspect(target, item, locks) {
  const dir = path.join(target, ".agents", "skills", item.id);
  if (lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink()) {
    return { ...item, dir, state: "unmanaged", present: true };
  }
  const lock = Object.hasOwn(locks, item.id) ? locks[item.id] : undefined;
  const present = existsSync(safePath(dir, "SKILL.md"));
  const changed = lock && ((lock.sourceType && lock.sourceType !== "github") || lock.source !== item.source || (lock.skillName ?? item.id) !== item.skill ||
    (item.ref && lock.commit !== item.ref));
  let state = "installed";
  if (changed) state = "source changed";
  else if (!present) state = "missing";
  else if (!lock) state = "unmanaged";
  else if (lock.computedHash && (lstatSync(dir).isSymbolicLink() || !clean(dir, lock))) state = "locally modified";
  return { ...item, dir, lock, present, state };
}

export function inventory(target, preset, includeFoundation = false) {
  const project = optional(safePath(target, "foundation.skills.json"));
  const { entries, forbidden } = resolveCatalog(preset?.data, project);
  const locks = optional(safePath(target, "skills-lock.json")).skills ?? {};
  if (!object(locks)) fail("Invalid skills-lock.json");
  safePath(target, ".agents/skills");
  const items = [...entries.values()].map(item => inspect(target, item, locks));
  if (includeFoundation) items.push(inspect(target, {
    id: "project-foundation", skill: "project-foundation", source: "bhoudebert/project-foundation",
    origin: "Foundation", policy: "available",
  }, locks));
  const violations = [...forbidden].filter(id => Object.hasOwn(locks, id) || existsSync(path.join(target, ".agents", "skills", id)));
  const active = new Set(items.filter(item => ["required", "recommended"].includes(item.policy)).map(item => item.id));
  const candidates = new Set([...Object.keys(locks), ...items.filter(item => item.present).map(item => item.id)]);
  const review = [...candidates].filter(id => validId(id) && !active.has(id) && !forbidden.has(id))
    .map(id => "Review optional skill " + id + " (local files or lock entry). Keep if needed or remove manually.");
  return { items, violations, review };
}

function summary(item) {
  const previous = item.state === "source changed" ? " WARNING previous: " + JSON.stringify([item.lock.source, item.lock.skillName ?? item.id, item.lock.commit]) : "";
  return [item.id, item.policy, item.state, item.origin, providerName(item)].join("  ") + previous;
}

export function reportSkills(target, preset, out) {
  const { items, violations, review } = inventory(target, preset);
  for (const note of review) out(note);
  for (const item of items) {
    if (["required", "recommended"].includes(item.policy) || item.state === "source changed") out(summary(item));
  }
  for (const id of violations) out("Forbidden skill detected: " + id);
  if (items.some(i => i.policy === "required" && i.state !== "installed")) out("Preview required installations with skills sync. Review sources before skills sync --apply.");
  return violations.length || items.some(i => i.state === "source changed" || (i.policy === "required" && i.state !== "installed")) ? 1 : 0;
}

function install(target, args) {
  const home = path.join(target, "home");
  const env = { ...process.env, HOME: home, USERPROFILE: home, XDG_CONFIG_HOME: path.join(home, ".config"),
    XDG_CACHE_HOME: path.join(home, ".cache"), npm_config_cache: path.join(home, "npm-cache"), DISABLE_TELEMETRY: "1" };
  for (const key of ["CODEX_HOME", "CLAUDE_CONFIG_DIR", "AGENTS_HOME", "GIT_DIR", "GIT_WORK_TREE"]) delete env[key];
  const result = spawnSync("npx", args, { cwd: target, env, stdio: "inherit", timeout: 180000 });
  if (result.status !== 0) fail("skills provider failed. Review the project and lockfile before retrying.");
}

function foundationRevision(channel) {
  return remoteRevision(channel).sha;
}

export function skillsCommand(target, preset, [action = "catalog", ...names], options, out, run = install, resolve = foundationRevision) {
  const update = action === "update";
  if (update && (names.length !== 1 || names[0] !== "project-foundation")) fail("Expected skills update project-foundation");
  const syncFoundation = action === "sync" && options.installFoundation === true;
  const includeFoundation = syncFoundation || update || action === "doctor" || ["add", "info"].includes(action) && names.includes("project-foundation");
  const { items, violations } = inventory(target, preset, includeFoundation);
  checkAgent(options.agent);
  if (action === "check" || action === "doctor") {
    const scope = preset ? preset.data.name + "@" + preset.data.version + (preset.profile ? "#" + preset.profile : "") : "no organization preset evaluated";
    const count = items.filter(item => item.policy === "required").length;
    const local = existsSync(path.join(target, "foundation.skills.json")) ? "foundation.skills.json" : "no project policy";
    out("Skill policy: " + scope + ", " + count + " required, " + local + ".");
  }
  if (action === "doctor") {
    if (names.length) fail("Unexpected skill IDs");
    out("Repository only. Codex, Gemini CLI and GitHub Copilot share .agents/skills. Claude Code uses .claude/skills.");
    for (const item of items) out(summary(item) + "  Claude path: " + linkState(target, item.id));
    return reportSkills(target, preset, out);
  }
  if (["catalog", "list", "check", "sync"].includes(action) && names.length) fail("Unexpected skill IDs");
  if (action === "catalog" || action === "list") {
    for (const item of items) out(summary(item));
    return 0;
  }
  if (action === "check") return reportSkills(target, preset, out);
  if (!["info", "add", "update", "sync"].includes(action)) fail("Expected skills catalog, info, check, add, update or sync");
  if (action !== "sync" && (!names.length || (action === "info" && names.length !== 1))) fail("Unexpected number of skill IDs");
  const selected = action === "sync" ? items.filter(i => i.policy === "required" || i.id === "project-foundation") : [...new Set(names)].map(id => {
    const item = items.find(i => i.id === id);
    if (!item) fail("Unknown skill: " + id);
    return item;
  });
  if (action === "info") {
    const { dir, lock, ...details } = selected[0];
    out(summary(selected[0]));
    out(JSON.stringify(details, null, 2));
    return 0;
  }
  for (const id of violations) out("Forbidden skill detected: " + id);
  const jobs = [];
  for (const item of selected) {
    out(summary(item));
    if (item.policy === "forbidden") fail("Forbidden skill: " + item.id);
    const link = options.agent === "claude-code" && linkState(target, item.id) !== "linked";
    if (link) out("Link .claude/skills/" + item.id + " to the shared project skill");
    let revision;
    if (update) {
      if (item.state !== "installed" || !clean(item.dir, item.lock)) {
        fail("Update requires a clean, locked project copy from the official source. Review skills doctor first.");
      }
    }
    if (update || (item.id === "project-foundation" && item.state === "missing" && (options.channel || !item.lock?.commit))) {
      const channel = options.channel ?? "stable";
      revision = resolve(channel);
      if (!/^[0-9a-f]{40}$/.test(revision)) fail("Invalid Foundation revision");
      out("Foundation " + channel + " " + (item.lock?.commit ?? "unknown") + " -> " + revision);
    }
    if (item.state === "installed" && (!update || revision === item.lock.commit)) {
      if (!update && options.channel) out("Already installed. Use skills update project-foundation to change revision.");
      if (link) jobs.push({ item, link });
      continue;
    }
    if (item.state === "locally modified") fail("Refusing to overwrite local changes to " + item.id);
    if (item.state === "unmanaged") fail("Refusing to overwrite unmanaged skill " + item.id);
    if (item.state === "source changed") {
      const approval = item.id + "=" + providerName(item);
      out("Review the change and pass --accept-source " + approval);
      if (options.apply && !options["accept-source"]?.includes(approval)) fail("Source change requires explicit acceptance");
    }
    const pin = revision ?? item.ref ?? (item.state !== "source changed" ? item.lock?.commit : undefined);
    if (pin !== undefined && (typeof pin !== "string" || !/^[a-f0-9]{40}$/.test(pin))) fail("Invalid locked commit");
    const args = ["--yes", "skills@1.11.0", "add", address({ ...item, ref: pin }), "--skill", item.skill];
    if (item.id !== item.skill) args.push("--rename", item.id);
    args.push("--agent", "codex", "--yes");
    out("Temporary workspace only: npx " + args.join(" "));
    jobs.push({ item, args, link, pin });
  }
  if (!jobs.length) out("No skills to install.");
  else if (!options.apply) out("Preview only. Review sources before adding --apply.");
  else {
    for (const { item } of jobs) {
      preflight(target, item, options.agent);
      if (existsSync(item.dir) && !clean(item.dir, item.lock)) fail("Refusing to replace local changes to " + item.id);
    }
    for (const { item, args, link, pin } of jobs) {
      if (args) stageSkill(target, item, args, run, (folder, entry) =>
        entry.sourceType === "github" && entry.source === item.source && (entry.skillName ?? item.id) === item.skill &&
        (!pin || entry.commit === pin) && clean(folder, entry));
      if (link) linkClaude(target, item.id);
      if (inventory(target, preset, includeFoundation).items.find(i => i.id === item.id)?.state !== "installed") fail("Installation not confirmed: " + item.id);
    }
  }
  return violations.length ? 1 : 0;
}
