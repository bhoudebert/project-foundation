import { writeFileSync } from "node:fs";
import path from "node:path";
import { plan } from "../../skills/project-foundation/scripts/foundation.mjs";
import { resolvePreset, validate } from "../../skills/project-foundation/scripts/lib/presets.mjs";
import { resolveCatalog } from "../../skills/project-foundation/scripts/lib/catalog.mjs";

export const personal = validate({ name: "my-foundation", version: "1.0.0", defaults: {}, catalog: { mode: "replace" } });

// The example IDs never leave the build process as installable references.
function catalogue(names) {
  return { mode: "replace", skills: Object.fromEntries(names.map((skill) => [skill, { skill, source: "example/training" }])) };
}

export function previewPolicies() {
  const effects = {
    available: "Available to add manually. Sync leaves it out.",
    recommended: "Suggested to contributors. Missing it does not fail the check or trigger installation.",
    required:
      "A missing skill fails the check. Sync proposes installing it in .agents/skills/ and recording it in skills-lock.json.",
    forbidden: "The check fails if this skill is installed. Foundation leaves removal to you.",
  };
  return Object.keys(effects)
    .map((key) => {
      const policy = key === "available" ? {} : { [key]: ["invoice-review"] };
      const { entries } = resolveCatalog({ catalog: catalogue(["invoice-review"]), skills: policy });
      const level = entries.get("invoice-review").policy;
      return `<div data-policy="${level}" ${key === "available" ? "" : "hidden"}>${effects[level]}</div>`;
    })
    .join("");
}

// A fictional team's preset. Render the same effective answers and skills as the CLI.
export function examples(dir, project) {
  const team = {
    name: "orbit",
    version: "2.0.0",
    profile_required: true,
    defaults: { default_branch: "main" },
    policies: { required: { default_branch: "main" } },
    catalog: catalogue(["change-review", "data-handling", "release-notes", "payment-audit"]),
    skills: { required: ["change-review"] },
    profiles: {
      internal: {
        instructions: "Write product documentation in French.",
        defaults: { codeql: false },
        skills: { required: ["data-handling"], recommended: ["release-notes"] },
      },
      opensource: {
        instructions: "Write contributor documentation in English.",
        defaults: { codeql: true },
        skills: { recommended: ["data-handling"] },
      },
      payments: {
        instructions: "Document reconciliation steps for every change.",
        defaults: { codeql: true },
        skills: { required: ["payment-audit"], recommended: ["data-handling"] },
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
      <div class="title">Profile / ${name}<span>${files.length} files</span></div>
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
