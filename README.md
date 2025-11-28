CentrAlign Agent 
-----------------------------------
Files:
- manifest.json
- popup.html
- popup.js
- background.js
- agent.js
- icon16.png, icon48.png, icon128.png

How to load:// ...existing code...

# CentrAlign Agent

CentrAlign Agent is a lightweight Chrome extension that demonstrates a small local "agent" performing semantic, keyword, and hybrid searches across an in-memory document set, with a Pinecone-like fallback stub for vector DB behavior. This is ideal for experimentation and local demos.

## Features
- Local semantic search (embedding-like token vectors).
- Fast keyword search for short/exact queries.
- Simple planner that chooses between `semantic_search`, `keyword_search`, or `hybrid`.
- Pinecone stub fallback to simulate external vector DB lookups.
- Popup UI for entering queries and viewing results + trace.

## Files
- [manifest.json](manifest.json) — extension manifest and permissions
- [popup.html](popup.html) — UI for entering queries and viewing results
- [popup.js](popup.js) — frontend logic for the popup
- [background.js](background.js) — service worker that proxies queries to the agent
- [agent.js](agent.js) — core logic: search tools and planner (see symbols below)
- [README.txt](README.txt) — this file

## Key functions and where to inspect them
- [`runAgent`](agent.js) — main entry for processing a query and returning a trace.
- [`plannerDecide`](agent.js) — planner logic to pick semantic/keyword/hybrid.
- [`semanticSearch`](agent.js) — token-based embedding + cosine similarity.
- [`keywordSearch`](agent.js) — token-count keyword matching.

Open any of the files above to inspect the implementation.

## How to load (developer)
1. Unzip the extension folder (if zipped).
2. Open chrome://extensions in Chrome.
3. Enable "Developer mode" (top-right).
4. Click "Load unpacked" and select the folder containing these files.

## Usage
1. Click the extension icon and type a query into the popup.
2. Choose a planner mode (`Auto`, `Semantic`, `Keyword`, `Hybrid`) or keep `Auto`.
3. Click "Run".
4. Inspect the Best Match, Top Results, and the trace (Show Trace).

## Notes for contributors
- The agent uses an in-memory list `LOCAL_DOCS` in [`agent.js`](agent.js). To add test documents, edit that array.
- Replace `pineconeStub` in [`agent.js`](agent.js) with real Pinecone (or other vector DB) calls to integrate external search.
- Background uses ES module imports; ensure `"type": "module"` and `"service_worker": "background.js"` are set in [manifest.json](manifest.json).

## Troubleshooting
- If popup fails to load, check Service Worker console under chrome://extensions (Inspect views).
- If messaging fails, confirm the background service worker is active and that `background.js` imports resolve.

## License & Attribution
Made for demo and experimentation. Developer: https://github.com/kh-parveg-hossain

// ...existing code...
1. Unzip folder
2. Open chrome://extensions
3. Enable Developer mode
4. Click 'Load unpacked' and select the folder


