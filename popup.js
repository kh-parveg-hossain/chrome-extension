const runBtn = document.getElementById("runBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");
const toggleTrace = document.getElementById("toggleTrace");
const downloadTraceBtn = document.getElementById("downloadTrace");

const queryEl = document.getElementById("query");
const modeEl = document.getElementById("mode");

const bestMatchEl = document.getElementById("bestMatch");
const topListEl = document.getElementById("topList");
const scoreEl = document.getElementById("score");
const tracePre = document.getElementById("tracePre");
const tracePanel = document.getElementById("tracePanel");
const updated = document.getElementById("updated");


function setLoading(on) {
  if (on) {
    runBtn.disabled = true;
    runBtn.innerHTML = `Running <span class="loading"></span>`;
  } else {
    runBtn.disabled = false;
    runBtn.innerHTML = 'Run';
  }
}

runBtn.addEventListener("click", () => {
  const query = queryEl.value.trim();
  if (!query) return alert("Enter a query.");
  const mode = modeEl.value;

  setLoading(true);

  chrome.runtime.sendMessage({ query, mode }, (res) => {
    setLoading(false);

    if (!res) {
      bestMatchEl.textContent = "No response.";
      return;
    }

    if (res.error) {
      bestMatchEl.textContent = "Error: " + res.error;
      return;
    }

    const best = res.best_match || { text: '—', score: 0, source: 'local' };
    bestMatchEl.textContent = best.text;
    scoreEl.textContent = (best.score ?? 0).toFixed(2) + " | " + (best.source || 'local');

    updated.textContent = new Date().toLocaleString();

    topListEl.innerHTML = "";
    const sem = res.trace?.semantic_top_k_scores || [];
    const key = res.trace?.keyword_top_k_scores || [];

    // show up to 6 combined items
    const combined = [];
    sem.forEach(s=>combined.push({type:'semantic',...s}));
    key.forEach(k=>combined.push({type:'keyword',...k}));
    combined.slice(0,6).forEach(item => {
      const div = document.createElement("div");
      div.className = "match";
      div.innerHTML = `
        <div style="font-size:13px">${item.text}</div>
        <div class="muted" style="margin-top:6px;">
          type: ${item.type} · score: <strong>${(item.score||0).toFixed(2)}</strong>
        </div>`;
      topListEl.appendChild(div);
    });

    tracePre.textContent = JSON.stringify(res.trace || {}, null, 2);
    if (res.used_fallback_tool) scoreEl.textContent += " (pinecone fallback used)";
  });
});

clearBtn.addEventListener("click", () => {
  queryEl.value = "";
  bestMatchEl.textContent = "—";
  topListEl.innerHTML = "";
  scoreEl.textContent = "—";
  tracePre.textContent = "—";
  updated.textContent = "—";
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(bestMatchEl.textContent);
    alert("Copied best match to clipboard");
  } catch (e) {
    alert("Copy failed");
  }
});

toggleTrace.addEventListener("click", () => {
  const showing = tracePanel.style.display === "block";
  tracePanel.style.display = showing ? "none" : "block";
  toggleTrace.textContent = showing ? "Show Trace" : "Hide Trace";
});

downloadTraceBtn.addEventListener("click", () => {
  const blob = new Blob([tracePre.textContent], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "trace.json";
  a.click();
  URL.revokeObjectURL(url);
});
