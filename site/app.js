const select = (selector) => document.querySelector(selector);
const menu = select("#menu");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  select("#nav").classList.toggle("open", open);
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
select("#nav").onclick = () => toggleMenu(false);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") toggleMenu(false);
});
const installer = select("#installer");
const firstPrompt = select("#prompt").textContent;
const prompts = {
  new: firstPrompt,
  preset: "Use project-foundation with github:your-org/your-preset@1.0.0. Summarize inherited defaults and ask only for missing decisions. Preview the files and project-local skill sources before writing. Do not push.",
  existing: "Use project-foundation to inspect this repository. Identify rules, hooks and CI we already have. Propose a gradual adoption plan that preserves them. Make no changes.",
  update: "Use project-foundation to check the running skill against stable, the recorded preset against its source and the project skills against their policy. Preview template changes and flag local edits. Make no changes.",
};

function choices(key, change) {
  const buttons = document.querySelectorAll("[data-" + key + "]");
  for (const button of buttons) button.onclick = () => {
    for (const item of buttons) item.setAttribute("aria-pressed", String(item === button));
    change(button.dataset[key]);
  };
}

function updateInstall() {
  const agent = select('[data-agent][aria-pressed="true"]').dataset.agent;
  const personal = select("#personal").checked;
  const dir = agent === "codex" ? ".agents/skills/" : ".claude/skills/";
  installer.textContent = `npx skills@1.11.0 add bhoudebert/project-foundation@v${installer.dataset.version} --skill project-foundation --agent ${agent}${personal ? " --global" : ""}`;
  select("#scope").textContent = personal
    ? "Available across projects in ~/" + dir + ". Project skills stay local."
    : "Run at the repository root. Review " + dir + " and skills-lock.json before committing.";
}
choices("agent", updateInstall);
select("#personal").onchange = updateInstall;
updateInstall();
const help = select("#prompt-help");
const defaultHelp = help.textContent;
choices("task", task => {
  select("#prompt").textContent = prompts[task];
  help.textContent = task === "preset" ? "Replace the example owner, repository and version with a preset you trust." : defaultHelp;
});

for (const button of document.querySelectorAll(".snippet .copy")) button.onclick = async () => {
  const code = button.parentElement.querySelector("code");
  const result = button.parentElement.querySelector("[role=status]");
  try {
    await navigator.clipboard.writeText(code.textContent);
    result.textContent = "Copied!";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    result.textContent = "Selected for copying";
  }
  setTimeout(() => { result.textContent = ""; }, 2200);
};

const { startMask, filesByMask, switches: settings } = JSON.parse(select("#options").textContent);
let mask = startMask;
const switches = document.querySelectorAll("[data-bit]");
function update(next) {
  const before = new Set(filesByMask[mask]);
  mask = next;
  for (const button of switches) button.setAttribute("aria-checked", String(Boolean(mask & (1 << button.dataset.bit))));
  const paths = filesByMask[mask];
  const added = paths.filter((path) => !before.has(path));
  const removed = [...before].filter((path) => !paths.includes(path));
  const changes = select("#changes");
  changes.hidden = mask === startMask && !added.length && !removed.length;
  changes.textContent = [added.length && "Added " + added.join(", "), removed.length && "Removed " + removed.join(", ")]
    .filter(Boolean)
    .join(" · ");
  select("[data-total]").textContent = paths.length;
  const folders = new Map();
  for (const file of paths) {
    const dir = file.slice(0, file.lastIndexOf("/") + 1) || "./";
    if (!folders.has(dir)) {
      const row = document.createElement("span");
      row.className = "tree-dir";
      row.textContent = dir;
      folders.set(dir, row);
    }
    const label = document.createElement("span");
    label.className = "tree-file";
    label.textContent = file.split("/").pop();
    folders.get(dir).append(label);
  }
  select("#tree").replaceChildren(...folders.values());
  builderPrompt();
}
for (const button of switches) button.onclick = () => update(mask ^ (1 << button.dataset.bit));
select("#reset").onclick = () => {
  policy.value = "available";
  previewPolicy();
  update(startMask);
  select("#changes").hidden = true;
  select("#tree").scrollTop = 0;
};
const policy = select("#policy");
function builderPrompt() {
  const options = settings.map(({ label, bit }) => label + " " + (mask & (1 << bit) ? "on" : "off"));
  select("#builder-prompt").textContent = "Use project-foundation to preview a Node billing app for small shops. " +
    options.join(", ") + ". Check visibility and prerequisites. Treat invoice review as an example of a skill " +
    "with policy “" + policy.value + "”. Ask for a real source before configuring it. Do not install or write anything.";
  select("#builder-chat").hidden = false;
}
function previewPolicy() {
  builderPrompt();
  for (const panel of document.querySelectorAll("[data-policy]")) panel.hidden = panel.dataset.policy !== policy.value;
}
policy.onchange = previewPolicy;
previewPolicy();

const profiles = document.querySelectorAll("[data-profile]");
for (const button of profiles) {
  button.onclick = () => {
    for (const other of profiles) other.setAttribute("aria-pressed", String(other === button));
    for (const panel of document.querySelectorAll("[data-example]")) {
      panel.hidden = panel.dataset.example !== button.dataset.profile;
    }
  };
}
