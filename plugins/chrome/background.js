// Futels Shield for Chrome: the right-click "Check this link" item. The check runs here, offline (engine.js is
// the same checker as the Shield Android app and the Futels API), and the answer opens in a small window.
import { analyze } from "./engine.js";

const MENU = "futels-check-link";
const MENU_TEXT = "futels-check-text";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: MENU, title: "Check this link with Futels Shield", contexts: ["link"] });
  chrome.contextMenus.create({ id: MENU_TEXT, title: "Check this text with Futels Shield", contexts: ["selection"] });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  const text = info.menuItemId === MENU ? info.linkUrl : info.selectionText;
  if (!text) return;
  const result = analyze(text);
  await chrome.storage.session.set({ pending: { text, at: Date.now() } });
  const colours = { dangerous: "#c62828", suspicious: "#e08a00", safe: "#2e7d5b" };
  chrome.action.setBadgeBackgroundColor({ color: colours[result.verdict] });
  chrome.action.setBadgeText({ text: result.verdict === "safe" ? "" : "!" });
  chrome.windows.create({ url: "popup.html?from=menu", type: "popup", width: 420, height: 620 });
});
