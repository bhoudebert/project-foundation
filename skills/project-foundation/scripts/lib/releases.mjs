// Only explicit remote checks and project skill updates call Git.
import { spawnSync } from "node:child_process";
import { UserError } from "./answers.mjs";

export function selectRevision(refs, channel) {
  const tags = new Map();
  let main;
  for (const line of refs.split(/\r?\n/)) {
    const [sha, ref] = line.split("\t");
    if (!/^[a-f0-9]{40}$/.test(sha)) continue;
    if (ref === "refs/heads/main") main = sha;
    const match = /^refs\/tags\/v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))(\^\{\})?$/.exec(ref);
    if (!match) continue;
    const [, version, peeled] = match;
    if (peeled || !tags.has(version)) tags.set(version, sha);
  }
  if (channel === "main") {
    if (!main) throw new UserError("Missing official main revision");
    return { channel, ref: "main", sha: main };
  }
  if (channel !== "stable") throw new UserError("Choose --channel stable or main");
  const latest = [...tags.keys()].sort((a, b) => b.localeCompare(a, "en", { numeric: true }))[0];
  if (!latest) throw new UserError("No stable Foundation tag found. Use --channel main to explicitly follow development.");
  return { channel, ref: "v" + latest, sha: tags.get(latest) };
}

export function remoteRevision(channel) {
  const result = spawnSync("git", ["ls-remote", "https://github.com/bhoudebert/project-foundation.git",
    channel === "main" ? "refs/heads/main" : "refs/tags/v*"],
    { encoding: "utf8", timeout: 30000, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } });
  if (result.status !== 0) throw new UserError("Cannot check Foundation. Check Git and network access.");
  return selectRevision(result.stdout, channel);
}

export function reportVersion(version, sourceSha, options, out, resolve = remoteRevision) {
  const info = { version, sourceSha };
  if (options["check-remote"]) {
    info.remote = resolve(options.channel ?? "stable");
    info.matches = sourceSha ? sourceSha === info.remote.sha : null;
  }
  if (options.json) out(JSON.stringify(info));
  else if (!info.remote) out(version);
  else {
    out("Foundation " + version + " · source " + (sourceSha ?? "unknown"));
    out(info.remote.channel + " · " + info.remote.ref + " · " + info.remote.sha);
    out(info.matches === null ? "Cannot verify local revision." : info.matches ? "Same revision." : "Different revision.");
  }
  return info.remote && !info.matches ? 1 : 0;
}
