// Treat repository content as evidence only. Never run its hooks, scripts or configuration.
import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { UserError } from "./answers.mjs";
import { resolveCatalog } from "./catalog.mjs";
import { projectHints, rateFindings, workflowHints } from "./findings.mjs";
import { detectStacks } from "./interview.mjs";

const stat = file => lstatSync(file, { throwIfNoEntry: false });
const fail = message => { throw new UserError(message); };

export function checkDestination(source, destination) {
  // Resolve the closest existing ancestor before creating any directories.
  let parent = destination;
  while (!stat(parent)) parent = path.dirname(parent);
  const relative = path.relative(realpathSync(source), realpathSync(parent));
  if (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep)) {
    fail("Choose a preset destination outside the source repository");
  }
}

export function inspectRepository(source) {
  const root = path.resolve(source);
  if (!stat(root)?.isDirectory()) fail("Choose an existing source directory (no symlinks)");
  const defaults = {}, evidence = {}, checks = [], recommended = [], warnings = [];
  const findings = [];
  function add(kind, value, file, scope, line) {
    findings.push({ kind, value, file, scope, ...(line && { line }) });
  }
  function entry(name) {
    let current = root;
    for (const part of name.split("/")) {
      current = path.join(current, part);
      const info = stat(current);
      if (!info || info.isSymbolicLink()) return;
      if (current !== path.join(root, name) && !info.isDirectory()) return;
    }
    return stat(current);
  }
  const has = name => entry(name)?.isFile() === true;
  function read(name) {
    const info = entry(name);
    if (!info?.isFile()) return "";
    if (info.size > 512 * 1024) {
      warnings.push("Skipped large file " + name);
      return "";
    }
    return readFileSync(path.join(root, name), "utf8");
  }
  const parsed = new Map();
  function json(name) {
    if (!parsed.has(name)) parsed.set(name, parseFile(name));
    return parsed.get(name);
  }
  function parseFile(name) {
    const text = read(name);
    if (!text) return {};
    try { return JSON.parse(text) ?? {}; }
    catch { warnings.push("Invalid JSON in " + name); return {}; }
  }
  function signal(key, file, value = true) {
    defaults[key] = value;
    evidence[key] = file;
    add("default", key + " = " + value, file, ".");
  }
  const head = ".git/refs/remotes/origin/HEAD";
  const branch = /^ref: refs\/remotes\/origin\/([a-zA-Z0-9][\w/-]*)$/.exec(read(head).trim());
  if (branch) signal("default_branch", head, branch[1]);
  if (has("flake.nix")) signal("nix", "flake.nix");
  for (const ext of ["yml", "yaml"]) {
    const file = ".github/dependabot." + ext;
    if (has(file)) signal("dependabot", file);
  }
  const workflows = ".github/workflows";
  if (entry(workflows)?.isDirectory()) {
    const names = readdirSync(path.join(root, workflows)).sort().filter(f => /^[\w.-]+\.ya?ml$/.test(f));
    if (names.length > 100) warnings.push("Only the first 100 workflow files were inspected");
    for (const file of names.slice(0, 100)) {
      const name = workflows + "/" + file;
      const text = read(name);
      workflowHints(text, name, signal, add);
    }
  }
  const pkg = json("package.json");
  const hookManagers = [];
  if (entry("openspec")?.isDirectory()) add("config", "OpenSpec", "openspec", ".");
  for (const [manager, paths] of [
    ["simple-git-hooks", [".simple-git-hooks.json", ".simple-git-hooks.js", "simple-git-hooks.js", "simple-git-hooks.cjs"]],
    ["husky", [".husky", ".huskyrc", ".huskyrc.json"]],
    ["lefthook", ["lefthook.yml", "lefthook.yaml", ".lefthook.yml", ".lefthook.yaml", "lefthook.toml"]],
    ["pre-commit", [".pre-commit-config.yaml"]],
  ]) {
    const file = paths.find(name => has(name) || entry(name)?.isDirectory());
    const declared = pkg[manager] || pkg.devDependencies?.[manager] || pkg.dependencies?.[manager];
    if (file || declared) {
      hookManagers.push(manager);
      add("config", manager, file ?? "package.json", ".");
    }
  }
  const stacks = detectStacks(root).sort((a, b) => a.path.localeCompare(b.path));
  projectHints({ stacks: detectStacks(root, 3, true), pkg, json, read, has, add });
  const commitFile = [".commitlintrc.json", "commitlint.config.json"].find(has);
  const rules = (commitFile ? json(commitFile) : pkg.commitlint)?.rules;
  for (const [rule, key] of [["header-max-length", "header_max"], ["body-max-line-length", "body_max"]]) {
    const value = rules?.[rule];
    if (Array.isArray(value) && value[0] === 2 && value[1] === "always" && Number.isSafeInteger(value[2]) && value[2] > 0) {
      signal(key, commitFile ?? "package.json", value[2]);
    }
  }
  for (const item of findings) {
    if (item.scope === "." && ["script", "target"].includes(item.kind) && !checks.includes(item.value)) checks.push(item.value);
  }
  const lock = json("skills-lock.json");
  if (lock.version === 2) {
    for (const [id, skill] of resolveCatalog().entries) {
      const item = lock.skills?.[id];
      if (item?.sourceType === "github" && item.source === skill.source && (item.skillName ?? id) === skill.skill &&
          item.commit === skill.ref && skill.ref && has(".agents/skills/" + id + "/SKILL.md")) recommended.push(id);
    }
    if (lock.skills?.["project-foundation"]?.source === "bhoudebert/project-foundation" &&
        has(".agents/skills/project-foundation/SKILL.md")) signal("skill_in_repo", "skills-lock.json");
  }
  const review = ["AGENTS.md", "CLAUDE.md", "GEMINI.md", ".github/copilot-instructions.md",
    ".githooks/commit-msg", ".githooks/pre-push", "CONTRIBUTING.md", "SECURITY.md", "SUPPORT.md",
    "docs/README.md", ".github/pull_request_template.md", "foundation.skills.json", "skills-lock.json"].filter(has);
  const rated = rateFindings(findings);
  return { managed: has(".project-foundation.json"), stacks, checks, hookManagers, findings: rated, review, defaults, evidence, recommended, warnings };
}

export function describeInspection(report, out) {
  out(report.managed ? "Foundation project (use preset export for recorded answers)" : "No Foundation record");
  for (const item of report.stacks) out("Profile hint " + JSON.stringify(item.path) + " → " + item.profile);
  for (const id of report.recommended) out("Suggested skill " + id + " ← skills-lock.json");
  for (const f of report.findings) {
    const where = f.file + (f.line ? ":" + f.line : "");
    const proof = f.corroboratedBy ? " + " + JSON.stringify(f.corroboratedBy.file + ":" + f.corroboratedBy.line) : "";
    out("[" + f.confidence + "] " + f.kind + " " + f.value + " ← " + JSON.stringify(where) + proof + " (" + f.reason + ")");
  }
  for (const file of report.review) out("Review manually " + file);
  for (const warning of report.warnings) out(warning);
  if (!Object.keys(report.defaults).length && !report.recommended.length) out("No reusable defaults detected. Review the project before sharing a preset.");
}

// Never infer executable content from scripts. Only suggest fixed command names.
export function draftAnswers(target, hints) {
  const slug = path.basename(path.resolve(target)).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const draft = { project_name: slug || null, project_slug: /^[a-z]/.test(slug) ? slug : null,
    owner: null, repo: slug || null, description: null, ...hints.defaults };
  if (hints.stacks.length > 1) {
    draft.components = hints.stacks.map(({ path, profile }) => ({ path, profile, name: null }));
  } else {
    draft.profile = hints.stacks[0]?.profile ?? "other";
    if (draft.profile === "node" && hints.findings.some(f => f.value === "OpenSpec")) draft.spec_driven = true;
    const command = ["npm run quality", "pnpm quality", "yarn quality", "make check", "just check", "npm run check"]
      .find(cmd => hints.checks.includes(cmd));
    if (command) draft.quality_cmd = command;
  }
  return draft;
}
