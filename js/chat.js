/* ============================================================
   Chat UI — messages, ticks, typing indicator, streaming replies.
   ============================================================ */
window.Chat = (function () {
  var C = window.CONFIG;
  var SVG_NS = "http://www.w3.org/2000/svg";

  var els = {
    chat: $id("chat"),
    messages: $id("messages"),
    presence: $id("presence"),
    input: $id("input"),
    composer: $id("composer"),
    sendBtn: $id("sendBtn"),
    micBtn: $id("micBtn"),
    moreBtn: $id("moreBtn"),
    dropdown: $id("dropdown"),
    backBtn: $id("backBtn"),
    avatarBtn: $id("avatarBtn"),
    suggestions: $id("suggestions"),
    aboutModal: $id("aboutModal"),
    closeAbout: $id("closeAbout"),
    aboutClose: $id("aboutClose")
  };

  var history = [];
  var busy = false;
  var sysPrompt = null;

  /* ---------- helpers ---------- */
  function $id(id) { return document.getElementById(id); }

  function loadHistory() {
    try {
      var raw = localStorage.getItem(C.STORAGE_KEYS.HISTORY);
      history = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(history)) history = [];
    } catch (e) { history = []; }
  }
  function persist() {
    try { localStorage.setItem(C.STORAGE_KEYS.HISTORY, JSON.stringify(history)); } catch (e) {}
  }
  function clearStorage() {
    try { localStorage.removeItem(C.STORAGE_KEYS.HISTORY); } catch (e) {}
  }

  function fmtTime(ts) {
    var d = new Date(ts);
    var h = d.getHours(), m = d.getMinutes();
    var ap = h >= 12 ? "PM" : "AM";
    var h12 = h % 12 || 12;
    return h12 + ":" + String(m).padStart(2, "0") + " " + ap;
  }

  function scrollBottom(smooth) {
    els.chat.scrollTo({ top: els.chat.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  }

  function makeTicks(read) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 18 12");
    svg.setAttribute("class", "tick" + (read ? " read" : ""));
    var p1 = document.createElementNS(SVG_NS, "path");
    p1.setAttribute("d", "M11.36 2.04 5.52 7.88l-2.3-2.3L2 6.85l3.52 3.52L12.7 3.4 11.36 2.04z");
    p1.setAttribute("fill", "currentColor");
    var p2 = document.createElementNS(SVG_NS, "path");
    p2.setAttribute("d", "M16.28 2.04l-5.84 5.84-1.16-1.16 1.36-1.36 4.2-4.2 1.44 1.44z");
    p2.setAttribute("fill", "currentColor");
    svg.appendChild(p1);
    svg.appendChild(p2);
    return svg;
  }

  /* ---------- rendering ---------- */
  function render() {
    els.messages.innerHTML = "";

    var enc = document.createElement("div");
    enc.className = "chat-enc";
    var lock = document.createElementNS(SVG_NS, "svg");
    lock.setAttribute("viewBox", "0 0 24 24");
    lock.setAttribute("width", "13");
    lock.setAttribute("height", "13");
    lock.setAttribute("fill", "currentColor");
    var lp = document.createElementNS(SVG_NS, "path");
    lp.setAttribute("d", "M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5zm-3 8V6a3 3 0 0 1 6 0v3z");
    lp.setAttribute("fill", "currentColor");
    lock.appendChild(lp);
    enc.appendChild(lock);
    enc.appendChild(document.createTextNode("Messages are end-to-end encrypted"));
    els.messages.appendChild(enc);

    history.forEach(function (m, i) {
      var prev = history[i - 1];
      var gap = !prev || prev.role !== m.role || (m.ts - prev.ts) > 10 * 60 * 1000;
      appendRow(m, gap, i === history.length - 1 ? false : hasNextRead(m, i));
    });

    updateSuggestions();
    scrollBottom(false);
  }

  function hasNextRead(msg, i) {
    var next = history[i + 1];
    return next && next.role === "bot";
  }

  function appendRow(msg, gap, read) {
    var row = document.createElement("div");
    row.className = "msg " + (msg.role === "user" ? "out" : "in") + " enter" + (gap ? " gap" : "");

    var bubble = document.createElement("div");
    bubble.className = "bubble";

    if (msg.role === "bot") {
      var head = document.createElement("div");
      head.className = "bubble-head";
      var im = document.createElement("img");
      im.src = C.AVATAR;
      im.alt = "Nani";
      var name = document.createElement("span");
      name.textContent = "Natural Star Nani";
      head.appendChild(im);
      head.appendChild(name);
      bubble.appendChild(head);
    }

    var text = document.createElement("div");
    text.className = "bubble-text";
    text.textContent = msg.text;
    bubble.appendChild(text);

    var meta = document.createElement("div");
    meta.className = "bubble-meta";
    var time = document.createElement("span");
    time.className = "time";
    time.textContent = fmtTime(msg.ts);
    meta.appendChild(time);
    if (msg.role === "user") meta.appendChild(makeTicks(read));
    bubble.appendChild(meta);

    row.appendChild(bubble);
    els.messages.appendChild(row);
  }

  function addMessage(role, text, ts) {
    var msg = { role: role, text: text, ts: ts || Date.now() };
    history.push(msg);
    persist();
    var prev = history[history.length - 2];
    var gap = !prev || prev.role !== role;
    appendRow(msg, gap, role === "user" ? false : true);
    scrollBottom(true);
    return msg;
  }

  /* ---------- bot streaming bubble ---------- */
  function createBotStreamRow() {
    var row = document.createElement("div");
    row.className = "msg in enter";

    var bubble = document.createElement("div");
    bubble.className = "bubble";

    var head = document.createElement("div");
    head.className = "bubble-head";
    var im = document.createElement("img");
    im.src = C.AVATAR;
    im.alt = "Nani";
    var name = document.createElement("span");
    name.textContent = "Natural Star Nani";
    head.appendChild(im);
    head.appendChild(name);
    bubble.appendChild(head);

    var textEl = document.createElement("div");
    textEl.className = "bubble-text";
    var dots = document.createElement("div");
    dots.className = "typing-dots";
    dots.innerHTML = "<span></span><span></span><span></span>";
    textEl.appendChild(dots);
    bubble.appendChild(textEl);

    var meta = document.createElement("div");
    meta.className = "bubble-meta";
    var time = document.createElement("span");
    time.className = "time";
    time.textContent = fmtTime(Date.now());
    meta.appendChild(time);
    bubble.appendChild(meta);

    row.appendChild(bubble);
    els.messages.appendChild(row);
    scrollBottom(true);

    return { row: row, textEl: textEl, meta: meta };
  }

  function setStreamText(textEl, full) {
    if (textEl.querySelector(".typing-dots")) textEl.innerHTML = "";
    textEl.textContent = full;
    scrollBottom(true);
  }

  function showTyping() {
    els.presence.textContent = "typing…";
    els.presence.classList.add("typing");
  }
  function showOnline() {
    els.presence.textContent = "online";
    els.presence.classList.remove("typing");
  }

  function markLastUserRead() {
    var rows = els.messages.querySelectorAll(".msg.out .tick");
    var last = rows[rows.length - 1];
    if (last) last.classList.add("read");
  }

  /* ---------- suggestions ---------- */
  function userMsgCount() {
    return history.filter(function (m) { return m.role === "user"; }).length;
  }

  function updateSuggestions() {
    if (userMsgCount() >= 2) {
      els.suggestions.hidden = true;
      els.suggestions.innerHTML = "";
      return;
    }
    els.suggestions.innerHTML = "";
    C.SUGGESTIONS.forEach(function (s) {
      var b = document.createElement("button");
      b.className = "chip";
      b.textContent = s;
      b.addEventListener("click", function () { send(s); });
      els.suggestions.appendChild(b);
    });
    els.suggestions.hidden = false;
  }

  /* ---------- system prompt ---------- */
  function getSystemPrompt() {
    if (sysPrompt) return Promise.resolve(sysPrompt);
    return fetch(C.SYSTEM_PROMPT_URL)
      .then(function (r) {
        if (!r.ok) throw new Error("fetch failed");
        return r.text();
      })
      .then(function (text) {
        sysPrompt = (text || "").trim() + "\n" + C.GUARD_PROMPT;
        return sysPrompt;
      })
      .catch(function () {
        sysPrompt = C.FALLBACK_SYSTEM_PROMPT + "\n" + C.GUARD_PROMPT;
        return sysPrompt;
      });
  }

  function buildContents() {
    var list = history.slice(-C.MAX_HISTORY);
    return list.map(function (m) {
      return { role: m.role === "user" ? "user" : "model", parts: [{ text: m.text }] };
    });
  }

  /* ---------- send / stream ---------- */
  function send(text) {
    text = (text || "").trim();
    if (!text || busy) return;

    var apiKey = Settings.getApiKey();
    if (!apiKey) {
      Settings.toast("Add your Gemini API key to start chatting");
      Settings.open();
      return;
    }
    var model = Settings.getModel();
    if (!model) {
      Settings.toast("Pick a model in Settings");
      Settings.open();
      return;
    }

    els.input.value = "";
    updateComposerState();

    addMessage("user", text);
    updateSuggestions();

    var row = createBotStreamRow();
    showTyping();
    busy = true;
    els.sendBtn.classList.add("disabled");

    getSystemPrompt().then(function (sys) {
      return reply(row, sys, apiKey, model);
    }).catch(function (err) {
      finishError(row, err && err.message ? err.message : "Something went wrong. Try again.");
    }).then(function () {
      busy = false;
      els.sendBtn.classList.remove("disabled");
      showOnline();
      markLastUserRead();
      persist();
    });
  }

  async function reply(row, sys, apiKey, model) {
    var contents = buildContents();
    try {
      var full = await Gemini.stream({
        apiKey: apiKey,
        model: model,
        contents: contents,
        systemInstruction: sys,
        onToken: function (delta, all) { setStreamText(row.textEl, all); }
      });
      finishOk(row, full);
    } catch (e) {
      // Non-stream fallback
      try {
        var full2 = await Gemini.generate({
          apiKey: apiKey,
          model: model,
          contents: contents,
          systemInstruction: sys
        });
        finishOk(row, full2);
      } catch (e2) {
        finishError(row, (e2 && e2.message) || (e && e.message) || "Could not reach Gemini. Check your key & model.");
      }
    }
  }

  function finishOk(row, text) {
    if (!text || !text.trim()) {
      finishError(row, "Nani went quiet... model returned an empty reply. Try again.");
      return;
    }
    setStreamText(row.textEl, text);
    row.meta.querySelector(".time").textContent = fmtTime(Date.now());
    addToHistory("bot", text);
  }

  function finishError(row, message) {
    row.row.classList.add("enter");
    var b = row.row.querySelector(".bubble");
    b.classList.add("err");
    setStreamText(row.textEl, "");
    var title = document.createElement("span");
    title.className = "err-title";
    title.textContent = "Message failed";
    row.textEl.appendChild(title);
    row.textEl.appendChild(document.createTextNode(message));
    row.meta.querySelector(".time").textContent = fmtTime(Date.now());
    Settings.toast("Nani couldn't reply. " + message);
  }

  function addToHistory(role, text) {
    var msg = { role: role, text: text, ts: Date.now() };
    history.push(msg);
    persist();
  }

  /* ---------- composer state ---------- */
  function updateComposerState() {
    var has = els.input.value.trim().length > 0;
    els.composer.classList.toggle("has-text", has);
  }

  function clearChat() {
    history = [];
    clearStorage();
    render();
    Settings.toast("Chat cleared. Nani says hi again!");
    els.input.value = "";
    updateComposerState();
    els.input.focus();
  }

  /* ---------- modals / menu ---------- */
  function toggleDropdown(forceClose) {
    if (forceClose) { els.dropdown.hidden = true; return; }
    els.dropdown.hidden = !els.dropdown.hidden;
  }

  function openAbout() {
    els.aboutModal.hidden = false;
  }
  function closeAbout() {
    els.aboutModal.hidden = true;
  }

  /* ---------- init ---------- */
  function init() {
    loadHistory();

    if (!history.length) {
      addToHistory("bot", C.WELCOME);
    }
    render();

    els.input.addEventListener("input", updateComposerState);
    els.input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        send(els.input.value);
      }
    });
    els.sendBtn.addEventListener("click", function () { send(els.input.value); });

    els.moreBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      toggleDropdown();
    });
    document.addEventListener("click", function (e) {
      if (!els.dropdown.hidden && !els.dropdown.contains(e.target) && !els.moreBtn.contains(e.target)) {
        toggleDropdown(true);
      }
    });
    els.dropdown.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-action]");
      if (!btn) return;
      toggleDropdown(true);
      var action = btn.getAttribute("data-action");
      if (action === "settings") Settings.open();
      else if (action === "theme") toggleTheme();
      else if (action === "about") openAbout();
      else if (action === "clear") {
        if (confirm("Clear this entire chat?")) clearChat();
      }
    });

    els.backBtn.addEventListener("click", function () { Settings.toast("You can't leave — Nani is talking to you! 😄"); });
    els.avatarBtn.addEventListener("click", openAbout);
    els.closeAbout.addEventListener("click", closeAbout);
    els.aboutClose.addEventListener("click", closeAbout);

    document.addEventListener("nani:clear-chat", clearChat);
    document.addEventListener("nani:settings-saved", function (e) {
      var d = e.detail || {};
      if (d.key) Settings.toast("Ready! Chat with Nani using " + (d.model || C.DEFAULT_MODEL));
    });

    /* Open settings on first visit so the user can add their API key. */
    if (!Settings.getApiKey()) {
      setTimeout(function () {
        Settings.open();
        Settings.toast("Welcome! Add your free Gemini API key to chat with Nani.");
      }, 450);
    }
  }

  function toggleTheme() {
    var cur = document.documentElement.getAttribute("data-theme");
    document.dispatchEvent(new CustomEvent("nani:theme-toggle", { detail: { theme: cur === "dark" ? "light" : "dark" } }));
  }

  return { init: init, send: send, clearChat: clearChat };
})();

document.addEventListener("nani:theme-toggle", function (e) {
  var theme = e.detail.theme;
  try { localStorage.setItem(window.CONFIG.STORAGE_KEYS.THEME, theme); } catch (err) {}
  document.documentElement.setAttribute("data-theme", theme);
  var btns = document.querySelectorAll("#themeRow .theme-btn");
  Array.prototype.forEach.call(btns, function (b) {
    b.classList.toggle("active", b.getAttribute("data-theme-value") === theme);
  });
});

document.addEventListener("DOMContentLoaded", function () {
  Settings.init();
  Chat.init();
});