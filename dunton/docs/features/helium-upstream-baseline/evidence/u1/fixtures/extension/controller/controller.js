"use strict";

const targetId = "oigbcjjdhkemknikiacjmpiblndlegld";

async function render() {
  const item = await chrome.management.get(targetId);
  for (const field of ["id", "enabled", "installType"]) {
    document.getElementById(field).textContent = String(item[field]);
  }
}

document.getElementById("disable").addEventListener("click", async () => {
  await chrome.management.setEnabled(targetId, false);
  await render();
});
document.getElementById("enable").addEventListener("click", async () => {
  await chrome.management.setEnabled(targetId, true);
  await render();
});
document.getElementById("uninstall").addEventListener("click", async () => {
  await chrome.management.uninstall(targetId, {showConfirmDialog: true});
});
render();
