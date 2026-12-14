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
  mask = next;
  for (const button of switches) button.setAttribute("aria-checked", String(Boolean(mask & (1 << button.dataset.bit))));
  const paths = filesByMask[mask];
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
select("#reset").onclick = () => update(startMask);
const filters = document.querySelectorAll(".filters button");
for (const button of filters)
  button.onclick = () => {
    for (const other of filters) other.setAttribute("aria-pressed", String(other === button));
    for (const card of document.querySelectorAll(".card"))
      card.hidden = button !== filters[0] && card.dataset.category !== button.textContent;
  };
