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
select(".copy").onclick = async () => {
  const result = select("[role=status]");
  const code = select(".command code");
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
  setTimeout(() => {
    result.textContent = "";
  }, 2200);
};

const { startMask, filesByMask } = JSON.parse(select("#options").textContent);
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
function previewPolicy() {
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
