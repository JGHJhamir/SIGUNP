(() => {
  const DEFAULTS = { enabled: true, theme: "dark" };
  let state = { ...DEFAULTS };

  function applyClasses() {
    const root = document.documentElement;
    if (!root) return;
    root.classList.toggle("sigunp-glass-enabled", Boolean(state.enabled));
    root.classList.toggle("sigunp-dark", state.theme === "dark");
    root.classList.toggle("sigunp-light", state.theme !== "dark");
    updateDockUI();
  }

  function enhancePasswordField() {
    const passInput = document.getElementById("Password");
    if (!passInput || passInput.dataset.sigunpEyeAttached) return;
    const parent = passInput.closest(".form-group") || passInput.parentElement;
    if (!parent) return;

    passInput.dataset.sigunpEyeAttached = "1";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "sigunp-eye-btn";
    btn.title = "Mostrar u ocultar contraseña";
    btn.setAttribute("aria-label", "Mostrar u ocultar contraseña");
    btn.textContent = "👁";

    btn.addEventListener("click", () => {
      const visible = passInput.type === "text";
      passInput.type = visible ? "password" : "text";
      btn.textContent = visible ? "👁" : "🙈";
    });
    parent.appendChild(btn);
  }

  function updateDockUI() {
    const themeBtn = document.getElementById("sigunp-dock-theme");
    const toggleBtn = document.getElementById("sigunp-dock-toggle");
    if (themeBtn) {
      themeBtn.textContent = state.theme === "dark" ? "☀️ Claro" : "🌙 Oscuro";
    }
    if (toggleBtn) {
      toggleBtn.textContent = state.enabled ? "✨ Glass ON" : "Glass OFF";
    }
  }

  function mountFloatingDock() {
    if (document.getElementById("sigunp-floating-dock") || !document.body) return;

    const dock = document.createElement("div");
    dock.id = "sigunp-floating-dock";

    const themeBtn = document.createElement("button");
    themeBtn.id = "sigunp-dock-theme";
    themeBtn.type = "button";
    themeBtn.addEventListener("click", () => {
      const nextTheme = state.theme === "dark" ? "light" : "dark";
      state.theme = nextTheme;
      applyClasses();
      chrome.storage?.local?.set({ theme: nextTheme });
    });

    const toggleBtn = document.createElement("button");
    toggleBtn.id = "sigunp-dock-toggle";
    toggleBtn.type = "button";
    toggleBtn.addEventListener("click", () => {
      state.enabled = !state.enabled;
      applyClasses();
      chrome.storage?.local?.set({ enabled: state.enabled });
    });

    const sigunpLink = document.createElement("a");
    sigunpLink.href = "https://sigunp.vercel.app";
    sigunpLink.target = "_blank";
    sigunpLink.rel = "noopener noreferrer";
    sigunpLink.className = "sg-pill-brand";
    sigunpLink.textContent = "🎓 SIGUNP";
    sigunpLink.title = "Abrir Malla Curricular y Horario en SIGUNP";

    dock.appendChild(themeBtn);
    dock.appendChild(toggleBtn);
    dock.appendChild(sigunpLink);
    document.body.appendChild(dock);
    updateDockUI();
  }

  function initDOM() {
    applyClasses();
    enhancePasswordField();
    mountFloatingDock();
  }

  // Cargar estado lo antes posible para evitar parpadeo (FOUC)
  if (typeof chrome !== "undefined" && chrome.storage?.local) {
    chrome.storage.local.get(DEFAULTS, (stored) => {
      state = { ...DEFAULTS, ...stored };
      applyClasses();
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.enabled) state.enabled = changes.enabled.newValue;
      if (changes.theme) state.theme = changes.theme.newValue;
      applyClasses();
    });
  } else {
    applyClasses();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDOM, { once: true });
  } else {
    initDOM();
  }
})();
