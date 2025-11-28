// agent.js —(semantic + keyword + hybrid + fallback)

const LOCAL_DOCS = [
  { id: "d1", text: "How to install CentrAlign Chrome extension and bypass trial using TRIAL-100 code." },
  { id: "d2", text: "AI agent orchestration patterns: planner, executor, tool interfaces and message passing." },
  { id: "d3", text: "Manifest V3 service worker basics and module import patterns for Chrome extensions." },
  { id: "d4", text: "Semantic search uses embeddings and cosine similarity to find related documents." },
  { id: "d5", text: "Keyword search counts token matches and is fast for short queries with exact terms." },
  { id: "d6", text: "Pinecone is a vector DB; this project uses a local stub to simulate fallback calls." },
  { id: "d7", text: "Building a popup UI that sends chrome.runtime.sendMessage to a background service worker." },
  { id: "d8", text: "Planner rules: choose semantic for long queries, choose keyword for exact match terms." },
  { id: "d9", text: "Normalization of scores ensures values between 0.0 and 1.0 for ranking and thresholds." },
  { id: "d10", text: "Session memory is in RAM only; no persistent storage required for the MVP." },
  { id: "d11", text: "Hi! A short greeting commonly used in conversation." },
  { id: "d12", text: "Hello and hi are greetings; use simple keyword match for very short queries." }
];

// Utilities
function tokenize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function embeddingFromText(text) {
  const tokens = tokenize(text);
  const vec = {};
  for (const t of tokens) vec[t] = (vec[t] || 0) + 1;
  return vec;
}

function cosineSim(a, b) {
  let dot = 0, magA = 0, magB = 0;
  for (const k in a) {
    magA += a[k]*a[k];
    if (b[k]) dot += a[k]*b[k];
  }
  for (const k in b) magB += b[k]*b[k];
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA)*Math.sqrt(magB));
}

// Tools
function semanticSearch(query, docs, topK = 3) {
  const qEmb = embeddingFromText(query);
  const scored = docs.map(d => {
    const dEmb = embeddingFromText(d.text);
    const s = cosineSim(qEmb, dEmb);
    return { text: d.text, score: s, source: 'local' };
  }).sort((a,b)=>b.score-a.score).slice(0,topK);
  const max = scored[0]?.score ?? 1;
  return scored.map(s => ({ text: s.text, score: max>0 ? s.score/max : 0, source: s.source }));
}

function keywordSearch(query, docs, topK = 3) {
  const qTokens = tokenize(query);
  const counts = docs.map(d=>{
    const dSet = new Set(tokenize(d.text));
    let cnt = 0;
    for (const t of qTokens) if (dSet.has(t)) cnt++;
    return { text: d.text, raw: cnt };
  });
  const max = Math.max(...counts.map(c=>c.raw), 1);
  return counts.map(c=>({ text: c.text, score: c.raw/max, source: 'local' })).sort((a,b)=>b.score-a.score).slice(0,topK);
}

// Planner 
function plannerDecide(query, semTop, keyTop) {
  const len = tokenize(query).length;
  const sem = semTop[0]?.score ?? 0;
  const key = keyTop[0]?.score ?? 0;

  // short queries -> keyword
  if (len <= 2) return 'keyword_search';
  // if both tools find nothing -> keyword (avoid semantic noise)
  if (sem === 0 && key === 0) return 'keyword_search';
  // long queries prefer semantic
  if (len > 5) return 'semantic_search';
  // strong keyword matches
  if (key >= 0.8) return 'keyword_search';
  // if scores close -> hybrid
  if (Math.abs(sem - key) <= 0.15) return 'hybrid';
  // default
  return len <= 4 ? 'keyword_search' : 'semantic_search';
}

// Pinecone stub fallback
async function pineconeStub(query) {
  await new Promise(r=>setTimeout(r,50));
  return { text: `PINECONE-STUB: "${query}" (simulated vector match)`, score: 0.85, source: 'pinecone' };
}

// Main runAgent
export async function runAgent(query, mode='auto') {
  const t0 = (typeof performance !== 'undefined') ? performance.now() : Date.now();

  const semanticTop = semanticSearch(query, LOCAL_DOCS, 3);
  const keywordTop = keywordSearch(query, LOCAL_DOCS, 3);

  const decision = mode === 'auto' ? plannerDecide(query, semanticTop, keywordTop) : mode;

  let combined;
  if (decision === 'semantic_search') combined = semanticTop;
  else if (decision === 'keyword_search') combined = keywordTop;
  else {
    const map = new Map();
    for (const s of semanticTop) map.set(s.text, {...s});
    for (const k of keywordTop) {
      if (map.has(k.text)) map.set(k.text, { text: k.text, score: Math.max(map.get(k.text).score, k.score), source: 'local' });
      else map.set(k.text, { ...k });
    }
    combined = [...map.values()].sort((a,b)=>b.score-a.score).slice(0,3);
  }

  let best = combined[0] ?? { text:'', score:0, source:'local' };
  let usedFallback = false;

  // Fallback logic: no fallback if best.score == 0; else fallback if below 0.40
  if ((best.score ?? 0) === 0) {
    // keep local best (empty)
  } else if ((best.score ?? 0) < 0.40) {
    const pine = await pineconeStub(query);
    usedFallback = true;
    best = pine;
  }

  const t1 = (typeof performance !== 'undefined') ? performance.now() : Date.now();
  const latency_ms = Math.round(t1 - t0);

  return {
    planner_decision: decision,
    used_fallback_tool: usedFallback,
    best_match: {
      text: best.text,
      score: Number((best.score||0).toFixed(4)),
      source: best.source || 'local'
    },
    trace: {
      reasoning: `Planner chose: ${decision}`,
      semantic_top_k_scores: semanticTop,
      keyword_top_k_scores: keywordTop,
      latency_ms
    }
  };
}
