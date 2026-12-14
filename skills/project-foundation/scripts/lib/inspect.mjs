// Treat repository content as evidence only. Never run its hooks, scripts or configuration.
import { lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { UserError } from "./answers.mjs";
import { resolveCatalog } from "./catalog.mjs";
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
  function json(name) {
    const text = read(name);
    if (!text) return {};
    try { return JSON.parse(text) ?? {}; }
    catch { warnings.push("Invalid JSON in " + name); return {}; }
  }
  function signal(key, file, value = true) {
    defaults[key] = value;
    evidence[key] = file;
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
      if (/^\s*(?:-\s*)?uses:\s*["']?github\/codeql-action\/init@/mi.test(text)) signal("codeql", name);
      if (/^\s*(?:-\s*)?uses:\s*["']?(?:googleapis|google-github-actions)\/release-please-action@/mi.test(text)) signal("release_please", name);
    }
  }
  const pkg = json("package.json");
  const scripts = pkg.scripts;
  const commitFile = [".commitlintrc.json", "commitlint.config.json"].find(has);
  const rules = (commitFile ? json(commitFile) : pkg.commitlint)?.rules;
  for (const [rule, key] of [["header-max-length", "header_max"], ["body-max-line-length", "body_max"]]) {
    const value = rules?.[rule];
    if (Array.isArray(value) && value[0] === 2 && value[1] === "always" && Number.isSafeInteger(value[2]) && value[2] > 0) {
      signal(key, commitFile ?? "package.json", value[2]);
    }
  }
  for (const key of ["quality", "check", "test"]) {
    if (typeof scripts?.[key] === "string") checks.push(key === "test" ? "npm test" : "npm run " + key);
  }
  const make = read("Makefile");
  const just = read("justfile") || read("Justfile");
  for (const key of ["quality", "check", "test"]) {
    if (new RegExp("^" + key + "\\s*:", "m").test(make)) checks.push("make " + key);
    if (new RegExp("^" + key + "\\s*:", "m").test(just)) checks.push("just " + key);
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
  const stacks = detectStacks(root).sort((a, b) => a.path.localeCompare(b.path));
  return { managed: has(".project-foundation.json"), stacks, checks, review, defaults, evidence, recommended, warnings };
}

export function describeInspection(report, out) {
  out(report.managed ? "Foundation project (use preset export for recorded answers)" : "No Foundation record");
  for (const item of report.stacks) out("Profile hint " + JSON.stringify(item.path) + " → " + item.profile);
  for (const [key, file] of Object.entries(report.evidence)) out(key + " = " + report.defaults[key] + " ← " + file);
  for (const id of report.recommended) out("Suggested skill " + id + " ← skills-lock.json");
  for (const cmd of report.checks) out("Check candidate (not executed) " + cmd);
  for (const file of report.review) out("Review manually " + file);
  for (const warning of report.warnings) out(warning);
  if (!Object.keys(report.defaults).length && !report.recommended.length) out("No reusable defaults detected. Review the project before sharing a preset.");
}
