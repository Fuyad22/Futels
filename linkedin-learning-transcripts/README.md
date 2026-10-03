# LinkedIn Learning Transcript Saver

Chrome (Manifest V3) extension that automatically saves the transcript of each LinkedIn Learning video you open.

## Install
1. Open `chrome://extensions`, enable **Developer mode**.
2. **Load unpacked** → select this folder.
3. Watch any video at `linkedin.com/learning/...`; a ✓ badge appears when a transcript is saved.
4. Click the toolbar icon to search, export (TXT / Markdown / JSON) or delete.

## How it works
- `injected.js` (page context) watches fetch/XHR responses for transcript JSON (`caption` + `transcriptStartAt` lines).
- `content.js` falls back to scraping the transcript panel if no network payload is seen (no timestamps).
- `background.js` stores records in `chrome.storage.local`.

Everything stays local in your browser. For personal study use; respect LinkedIn's terms and don't redistribute transcripts.

## Caveat
LinkedIn changes its API and markup without notice. The response matching and DOM selectors are best-effort; if saving stops working, open the Network tab, find the transcript request, and adjust `injected.js` / `content.js`.
