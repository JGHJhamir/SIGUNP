const DEFAULTS = { enabled: true, theme: "dark" };

const toggleEnabled = document.getElementById("toggle-enabled");
const statusBadge = document.getElementById("status-badge");
const btnDark = document.getElementById("btn-dark");
const btnLight = document.getElementById("btn-light");

function render(state) {
  toggleEnabled.checked = Boolean(state.enabled);
  statusBadge.textContent = state.enabled ? "Activo" : "Pausado";
  statusBadge.className = `badge ${state.enabled ? "active" : "inactive"}`;
  btnDark.classList.toggle("active", state.theme === "dark");
  btnLight.classList.toggle("active", state.theme !== "dark");
}

chrome.storage.local.get(DEFAULTS, (stored) => {
  render({ ...DEFAULTS, ...stored });
});

toggleEnabled.addEventListener("change", () => {
  const enabled = toggleEnabled.checked;
  chrome.storage.local.set({ enabled }, () => {
    chrome.storage.local.get(DEFAULTS, render);
  });
});

btnDark.addEventListener("click", () => {
  chrome.storage.local.set({ theme: "dark" }, () => {
    chrome.storage.local.get(DEFAULTS, render);
  });
});

btnLight.addEventListener("click", () => {
  chrome.storage.local.set({ theme: "light" }, () => {
    chrome.storage.local.get(DEFAULTS, render);
  });
});
