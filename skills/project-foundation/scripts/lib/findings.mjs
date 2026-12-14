// Findings are for review only. Never return arbitrary script bodies or command arguments.
const checkName = key => /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,63}$/.test(key) &&
  /(^|[:-])(quality|check|test|validate|verify|lint|typecheck|build|a11y|format-check|type-check)($|[:-])/.test(key);
const tools = [
  ["node --test", /^node --test/], ["pytest", /^(?:python3? -m )?pytest/],
  ["ruff check", /^ruff check/], ["cargo test", /^cargo test/], ["go test", /^go test/],
  ["dotnet test", /^dotnet test/], ["mvn verify", /^(?:mvn|\.\/mvnw) (?:-B )?verify/],
  ["./gradlew check", /^\.\/gradlew check/], ["pre-commit run", /^pre-commit run/],
];

function command(line) {
  const match = /^(npm run|npm|pnpm|yarn|bun|make|just) (?:run )?([\w:-]+)(?=\s|$)/.exec(line);
  if (match && checkName(match[2]) && (match[1] !== "npm" || match[2] === "test")) {
    const runner = match[1] === "npm run" && match[2] === "test" ? "npm" : match[1];
    return runner + " " + match[2];
  }
  return tools.find(([, pattern]) => {
    const prefix = pattern.exec(line)?.[0];
    return prefix && (!line[prefix.length] || /\s/.test(line[prefix.length]));
  })?.[0];
}

// Recognise literal run steps and indented blocks. Ignore unrelated YAML block contents.
export function workflowHints(text, file, signal, add) {
  const lines = text.split(/\r?\n/);
  const dirs = new Set();
  const steps = [];
  let block = null;
  for (const [i, raw] of lines.entries()) {
    if (!raw.trim() || raw.trimStart().startsWith("#")) continue;
    const indent = raw.length - raw.trimStart().length;
    if (block && indent > block.indent) {
      if (block.run) steps.push([i + 1, raw.trim()]);
      continue;
    }
    block = null;
    const line = raw.trim().replace(/^-\s+/, "");
    const run = line.startsWith("run:");
    if (/:\s*[|>][-+]?\s*(?:#.*)?$/.test(line)) {
      block = { indent: indent + (raw.trim().startsWith("- ") ? 2 : 0), run };
      continue;
    }
    if (/^uses:\s*["']?github\/codeql-action\/init@/i.test(line)) signal("codeql", file);
    if (/^uses:\s*["']?(?:googleapis|google-github-actions)\/release-please-action@/i.test(line)) signal("release_please", file);
    if (/^working-directory:/.test(line)) dirs.add(line.slice(18).trim().replace(/^["']|["']$/g, ""));
    if (run) steps.push([i + 1, line.slice(4).trim().replace(/^["']|["']$/g, "")]);
  }
  // Directory hints are file-wide. Never guess which step inherits a job or step override.
  const scope = dirs.size ? null : ".";
  for (const [number, line] of steps) {
    const value = command(line);
    if (value) add("workflow", value, file, scope, number);
  }
  for (const dir of dirs) {
    if (/^[\w./-]{1,140}$/.test(dir) && !dir.startsWith("/") && !dir.split("/").includes("..")) {
      add("directory", dir, file, null);
    }
  }
}

export function projectHints({ stacks, pkg, json, read, has, add }) {
  const paths = new Set([".", ...stacks.map(item => item.path)]);
  for (const dir of paths) {
    const prefix = dir === "." ? "" : dir + "/";
    const manifest = prefix + "package.json";
    const data = dir === "." ? pkg : json(manifest);
    const manager = /^(npm|pnpm|yarn|bun)@/.exec(data.packageManager)?.[1] ??
      [["pnpm-lock.yaml", "pnpm"], ["yarn.lock", "yarn"], ["bun.lock", "bun"]].find(([name]) => has(prefix + name))?.[1] ?? "npm";
    for (const key of Object.keys(data.scripts ?? {}).sort()) {
      if (!checkName(key) || typeof data.scripts[key] !== "string") continue;
      const runner = manager === "npm" && key !== "test" ? "npm run" : manager;
      add("script", runner + " " + key, manifest, dir);
    }
    for (const [name, runner] of [["Makefile", "make"], ["justfile", "just"], ["Justfile", "just"]]) {
      for (const line of read(prefix + name).split(/\r?\n/)) {
        const key = /^([\w-]+)\s*:(?!=)/.exec(line)?.[1];
        if (key && checkName(key)) add("target", runner + " " + key, prefix + name, dir);
      }
    }
  }
  for (const folder of [".githooks", ".husky"]) {
    for (const name of ["pre-commit", "commit-msg", "pre-push", "prepare-commit-msg"]) {
      const file = folder + "/" + name;
      if (!has(file)) continue;
      add("hook", name, file, ".");
      for (const [i, line] of read(file).split(/\r?\n/).entries()) {
        const value = command(line.trim());
        if (value) add("hook-check", value, file, ".", i + 1);
      }
    }
  }
  const configs = {
    "Commitlint": [".commitlintrc", ".commitlintrc.json", ".commitlintrc.yml", "commitlint.config.js", "commitlint.config.cjs", "commitlint.config.mjs", "commitlint.config.json"],
    "pre-commit": [".pre-commit-config.yaml"], "Lefthook": ["lefthook.yml", "lefthook.yaml"],
    "CODEOWNERS": ["CODEOWNERS", ".github/CODEOWNERS", "docs/CODEOWNERS"],
    "EditorConfig": [".editorconfig"], "Git attributes": [".gitattributes"],
    "semantic-release": [".releaserc", ".releaserc.json"], "Renovate": ["renovate.json", ".github/renovate.json"],
  };
  for (const [file, config] of [["package.json", pkg.commitlint], [".commitlintrc.json", json(".commitlintrc.json")],
    ["commitlint.config.json", json("commitlint.config.json")]]) {
    if ([config?.extends].flat().includes("@commitlint/config-conventional")) add("config", "Conventional Commits", file, ".");
  }
  if (pkg.commitlint) add("config", "Commitlint", "package.json", ".");
  for (const [name, files] of Object.entries(configs)) {
    for (const file of files) if (has(file)) add("config", name, file, ".");
  }
}

export function rateFindings(findings) {
  const observed = new Map(findings.filter(f => f.kind === "workflow" && f.scope === ".").map(f => [f.value, f]));
  for (const item of findings) {
    if (item.kind === "default") {
      const explicit = /^(default_branch|header_max|body_max) = /.test(item.value);
      item.confidence = explicit ? "high" : "medium";
      item.reason = explicit ? "explicit local setting" : "configuration detected, verify applicability";
      continue;
    }
    const declared = ["script", "target"].includes(item.kind);
    const matched = declared && item.scope === "." && observed.has(item.value);
    if (matched) {
      const { file, line } = observed.get(item.value);
      item.corroboratedBy = { file, line };
    }
    item.confidence = matched ? "high" : declared || ["hook", "config"].includes(item.kind) ? "medium" : "low";
    item.reason = matched ? "declared and referenced in CI" : declared ? "declared locally" :
      item.kind === "config" || item.kind === "hook" ? "file present, activation unknown" : "text match only";
  }
  return findings;
}
