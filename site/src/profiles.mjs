import { writeFileSync } from "node:fs";
import path from "node:path";
import { plan } from "../../skills/project-foundation/scripts/foundation.mjs";
import { resolvePreset } from "../../skills/project-foundation/scripts/lib/presets.mjs";
import { resolveCatalog } from "../../skills/project-foundation/scripts/lib/catalog.mjs";

// A fictional team's preset. Render the same effective answers and skills as the CLI.
export function examples(dir, project) {
  const team = {
    name: "orbit",
    version: "2.0.0",
    profile_required: true,
    defaults: { default_branch: "main" },
    policies: { required: { default_branch: "main" } },
    skills: { required: ["systematic-debugging", "verification-before-completion"] },
    profiles: {
      internal: {
        instructions: "Write product documentation in French.",
        defaults: { codeql: false },
        skills: { required: ["gdpr-compliant"], recommended: ["ponytail"] },
      },
      opensource: {
        instructions: "Write contributor documentation in English.",
        defaults: { codeql: true },
        skills: { recommended: ["gdpr-compliant"] },
      },
    },
  };
  writeFileSync(path.join(dir, "foundation.json"), JSON.stringify(team));
  return Object.keys(team.profiles)
    .map((name, i) => {
      const preset = resolvePreset(dir, undefined, name);
      const { files } = plan({ ...preset.data.defaults, ...project }, null, preset);
      const skills = [...resolveCatalog(preset.data).entries.values()];
      const list = (policy) =>
        skills
          .filter((s) => s.policy === policy)
          .map((s) => s.id)
          .join(", ");
      const scan = files.find((f) => f.dest.endsWith("/codeql.yml"));
      return `<div data-example="${name}" ${i ? "hidden" : ""}>
      <div class="title">orbit@${team.version} / ${name}<span>${files.length} files</span></div>
      <dl>
        <dt>Branch rule</dt><dd>${preset.data.policies.required.default_branch} required</dd>
        <dt>Agent instruction</dt><dd>${preset.data.instructions}</dd>
        <dt>Required skills</dt><dd>${list("required")}</dd>
        <dt>Recommended</dt><dd>${list("recommended")}</dd>
        <dt>CodeQL</dt><dd>${scan ? scan.dest : "No workflow generated"}</dd>
      </dl></div>`;
    })
    .join("");
}
