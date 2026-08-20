/* ============================================================
   Gemini REST client — streaming with non-stream fallback.
   Calls Google's public API directly from the browser using the
   user's API key (the key never leaves the browser).
   ============================================================ */
window.Gemini = (function () {
  var BASE = "https://generativelanguage.googleapis.com/v1beta/models/";

  function buildBody(contents, systemInstruction) {
    return {
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents: contents,
      generationConfig: {
        temperature: 0.9,
        topP: 0.95,
        maxOutputTokens: 1024
      }
    };
  }

  async function post(url, body, signal) {
    var res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: signal
    });
    if (!res.ok) {
      var msg = "Request failed (" + res.status + " " + res.statusText + ")";
      try {
        var data = await res.json();
        if (data && data.error && data.error.message) {
          msg = data.error.message;
          if (/API key|API_KEY|invalid/i.test(msg)) {
            msg = "Invalid API key. Check your Gemini key in Settings.";
          } else if (/model|not found|not supported/i.test(msg)) {
            msg = "Model not available. Pick another model in Settings.";
          }
        }
      } catch (e) { /* ignore */ }
      var err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return res;
  }

  /* Streamed response using server-sent events. Calls onToken(delta, full). */
  async function stream(opts) {
    var apiKey = opts.apiKey,
      model = opts.model,
      contents = opts.contents,
      systemInstruction = opts.systemInstruction,
      onToken = opts.onToken,
      signal = opts.signal;
    var url =
      BASE + encodeURIComponent(model) +
      ":streamGenerateContent?alt=sse&key=" + encodeURIComponent(apiKey);

    var res = await post(url, buildBody(contents, systemInstruction), signal);
    var reader = res.body.getReader();
    var decoder = new TextDecoder();
    var buffer = "";
    var full = "";

    while (true) {
      var chunk = await reader.read();
      if (chunk.done) break;
      buffer += decoder.decode(chunk.value, { stream: true });
      var nl;
      while ((nl = buffer.indexOf("\n")) !== -1) {
        var line = buffer.slice(0, nl).trim();
        buffer = buffer.slice(nl + 1);
        if (line.indexOf("data:") !== 0) continue;
        var payload = line.slice(5).trim();
        if (!payload) continue;
        var obj;
        try { obj = JSON.parse(payload); } catch (e) { continue; }
        var cands = obj.candidates || [];
        if (!cands.length) continue;
        var parts = (cands[0].content && cands[0].content.parts) || [];
        var text = parts.map(function (p) { return p.text || ""; }).join("");
        if (text) {
          full += text;
          if (onToken) onToken(text, full);
        }
      }
    }
    if (!full) throw new Error("Model returned an empty response.");
    return full;
  }

  /* Non-streaming fallback. */
  async function generate(opts) {
    var apiKey = opts.apiKey,
      model = opts.model,
      contents = opts.contents,
      systemInstruction = opts.systemInstruction,
      signal = opts.signal;
    var url =
      BASE + encodeURIComponent(model) +
      ":generateContent?key=" + encodeURIComponent(apiKey);

    var res = await post(url, buildBody(contents, systemInstruction), signal);
    var data = await res.json();
    var cands = data.candidates || [];
    if (!cands.length) throw new Error("Model returned an empty response.");
    var parts = (cands[0].content && cands[0].content.parts) || [];
    return parts.map(function (p) { return p.text || ""; }).join("");
  }

  return { stream: stream, generate: generate };
})();