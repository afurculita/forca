const projects = document.getElementById("projects");
const notice = document.getElementById("notice");

document.getElementById("open-panel").addEventListener("click", async () => {
  try {
    const window = await chrome.windows.getCurrent();
    await chrome.sidePanel.open({ windowId: window.id });
  } catch {
    notice.textContent = "Use the Dunton toolbar button to open the side panel.";
  }
});

try {
  const response = await chrome.runtime.sendMessage({ type: "runtime.request", requestType: "projects.list", payload: {} });
  if (!response?.ok) throw new Error(response?.error?.message);
  for (const project of response.data.projects.slice(0, 8)) {
    const item = document.createElement("span");
    item.className = "project";
    item.textContent = project.name;
    projects.append(item);
  }
  if (!response.data.projects.length) {
    document.getElementById("description").textContent = "Open Dunton to create your first local Project, then explicitly capture the useful pages from this window.";
  }
} catch (error) {
  notice.textContent = error.message || "Set up the local Dunton Runtime to show Projects here.";
}
