/* ============================================================
   Settings modal — API key, model picker, theme, clear chat.
   ============================================================ */
window.UI = window.UI || {};

window.Settings = (function () {
  var C = window.CONFIG;

  function $id(id) { return document.getElementById(id); }

  var els = {
    modal: $id("settingsModal"),
    close: $id("closeSettings"),
    apiKey: $id("apiKey"),
    toggleKey: $id("toggleKey"),
    modelSelect: $id("modelSelect"),
    customModel: $id("customModel"),
    themeRow: $id("themeRow"),
    clearChat: $id("clearChatBtn"),
    save: $id("saveSettings")
  };

  function toast(msg, ms) {
    var el = $id("toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, ms || 3200);
  }
  UI.toast = toast;

  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem(C.STORAGE_KEYS.THEME, theme); } catch (e) {}
    updateThemeButtons();
  }

  function getTheme() {
    try {
      return localStorage.getItem(C.STORAGE_KEYS.THEME) ||
        (window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    } catch (e) { return "dark"; }
  }

  function updateThemeButtons() {
    var cur = document.documentElement.getAttribute("data-theme");
    Array.prototype.forEach.call(els.themeRow.querySelectorAll(".theme-btn"), function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-theme-value") === cur);
    });
  }

  function getApiKey() {
    try { return localStorage.getItem(C.STORAGE_KEYS.API_KEY) || ""; } catch (e) { return ""; }
  }
  function getModel() {
    try { return localStorage.getItem(C.STORAGE_KEYS.MODEL) || C.DEFAULT_MODEL; } catch (e) { return C.DEFAULT_MODEL; }
  }

  function saveKey(key) {
    try { localStorage.setItem(C.STORAGE_KEYS.API_KEY, key.trim()); } catch (e) {}
  }
  function saveModel(model) {
    try { localStorage.setItem(C.STORAGE_KEYS.MODEL, model.trim() || C.DEFAULT_MODEL); } catch (e) {}
  }

  function populateModels() {
    var sel = els.modelSelect;
    sel.innerHTML = "";
    C.MODELS.forEach(function (m) {
      var opt = document.createElement("option");
      opt.value = m;
      opt.textContent = m + (m === C.DEFAULT_MODEL ? " (default)" : "");
      sel.appendChild(opt);
    });
    var custom = document.createElement("option");
    custom.value = "__custom__";
    custom.textContent = "Custom model…";
    sel.appendChild(custom);
    var saved = getModel();
    sel.value = saved;
    if (C.MODELS.indexOf(saved) === -1) {
      sel.value = "__custom__";
      els.customModel.value = saved;
      els.customModel.hidden = false;
    }
  }

  function open() {
    els.apiKey.value = getApiKey();
    populateModels();
    updateThemeButtons();
    els.modal.hidden = false;
    setTimeout(function () { els.apiKey.focus(); }, 80);
  }

  function close() {
    els.modal.hidden = true;
  }

  function save() {
    var key = els.apiKey.value.trim();
    var model = els.modelSelect.value === "__custom__"
      ? els.customModel.value.trim()
      : els.modelSelect.value;
    saveKey(key);
    saveModel(model);
    close();
    toast(key ? "Settings saved ✔" : "Saved. Add your Gemini API key to start chatting.");
    if (key) {
      document.dispatchEvent(new CustomEvent("nani:settings-saved", { detail: { key: key, model: model } }));
    }
  }

  function init() {
    setTheme(getTheme());
    els.close.addEventListener("click", close);
    els.save.addEventListener("click", save);
    els.toggleKey.addEventListener("click", function () {
      var t = els.apiKey.type === "password" ? "text" : "password";
      els.apiKey.type = t;
    });
    els.modelSelect.addEventListener("change", function () {
      els.customModel.hidden = els.modelSelect.value !== "__custom__";
      if (els.modelSelect.value !== "__custom__") {
        els.customModel.value = "";
      }
    });
    els.themeRow.addEventListener("click", function (e) {
      var btn = e.target.closest(".theme-btn");
      if (btn) setTheme(btn.getAttribute("data-theme-value"));
    });
    els.clearChat.addEventListener("click", function () {
      if (confirm("Clear this entire chat?")) {
        close();
        document.dispatchEvent(new CustomEvent("nani:clear-chat"));
      }
    });
  }

  return {
    init: init,
    open: open,
    close: close,
    getApiKey: getApiKey,
    getModel: getModel,
    toast: toast
  };
})();