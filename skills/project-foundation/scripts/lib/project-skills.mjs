import { spawnSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readlinkSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { UserError, readJson } from "./answers.mjs";

const fail = message => { throw new UserError(message); };
const stat = file => lstatSync(file, { throwIfNoEntry: false });
const shared = ".agents/skills";
const claude = ".claude/skills";
const lockfile = "skills-lock.json";
const agents = ["codex", "github-copilot", "gemini-cli", "claude-code"];

export function checkAgent(agent) {
  if (agent !== undefined && !agents.includes(agent)) fail("Choose --agent " + agents.join(", "));
}

export function safePath(root, relative) {
  let current = root;
  for (const part of relative.split("/")) {
    current = path.join(current, part);
    if (stat(current)?.isSymbolicLink()) fail("Refusing linked path: " + relative);
  }
  return current;
}

export function linkState(root, id) {
  const link = path.join(safePath(root, claude), id);
  if (!stat(link)) return "missing";
  if (stat(link).isSymbolicLink() && path.resolve(path.dirname(link), readlinkSync(link)) === path.resolve(root, shared, id)) return "linked";
  return "occupied";
}

export function preflight(root, item, agent) {
  const actual = realpathSync(root);
  if (actual === (existsSync(homedir()) ? realpathSync(homedir()) : homedir()) || actual === path.parse(actual).root ||
      !stat(path.join(actual, ".git")) || stat(path.join(actual, ".git")).isSymbolicLink()) fail("Choose a Git repository root, never your home directory");
  const result = spawnSync("git", ["-C", actual, "rev-parse", "--show-toplevel"], { encoding: "utf8" });
  if (result.status !== 0 || realpathSync(result.stdout.trim()) !== actual) fail("Expected the Git repository root");
  safePath(root, shared + "/" + item.id);
  const lock = safePath(root, lockfile);
  if (existsSync(lock) && readJson(lock).version !== 2) fail("Review the existing lock before using skills-lock.json v2");
  if (agent === "claude-code" && linkState(root, item.id) === "occupied") fail("Claude skill path already in use: " + item.id);
}

export function linkClaude(root, id) {
  if (linkState(root, id) === "linked") return;
  const dir = path.join(root, claude);
  mkdirSync(dir, { recursive: true });
  symlinkSync(path.relative(dir, path.join(root, shared, id)), path.join(dir, id), "dir");
}

// The provider only sees a scratch project. Import a verified skill and its lock entry,
// leaving other agent directories, repository configuration and user settings alone.
export function stageSkill(root, item, args, run, verify) {
  const scratch = mkdtempSync(path.join(tmpdir(), "foundation-download-"));
  try {
    run(scratch, args);
    const folder = safePath(scratch, shared + "/" + item.id);
    const sourceLock = safePath(scratch, lockfile);
    if (!existsSync(sourceLock) || !existsSync(path.join(folder, "SKILL.md"))) fail("Installation not confirmed: " + item.id);
    const provider = readJson(sourceLock);
    const entry = provider.skills?.[item.id];
    if (provider.version !== 2 || !entry || !verify(folder, entry)) fail("Unexpected skill content or source: " + item.id);
    const destination = path.join(root, shared);
    mkdirSync(destination, { recursive: true });
    const temp = mkdtempSync(path.join(destination, ".install-"));
    const lock = path.join(root, lockfile);
    const current = existsSync(lock) ? readJson(lock) : { version: 2, skills: {} };
    current.skills = { ...current.skills, [item.id]: entry };
    const previous = path.join(temp, "previous");
    const next = path.join(temp, "next");
    try {
      cpSync(folder, next, { recursive: true });
      writeFileSync(path.join(temp, lockfile), JSON.stringify(current, null, 2) + "\n");
      if (existsSync(item.dir)) renameSync(item.dir, previous);
      try {
        renameSync(next, item.dir);
        renameSync(path.join(temp, lockfile), lock);
      } catch (error) {
        if (!existsSync(next)) renameSync(item.dir, next);
        if (existsSync(previous)) renameSync(previous, item.dir);
        throw error;
      }
    } catch (error) {
      if (!existsSync(previous)) rmSync(temp, { recursive: true, force: true });
      throw error;
    }
    rmSync(temp, { recursive: true, force: true });
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
