const BLACKLIST_KEY_PREFIX = "BLACKLIST";
const CTX_TOGGLE_ID = "toggle-dark-mode";

const DISABLE_DARK_MODE_CSS = `:root { color-scheme: only light; }`;

chrome.runtime.onInstalled.addListener(function() {
    chrome.contextMenus.create({
        id: CTX_TOGGLE_ID,
        title: "Toggle Dark Mode",
        type: "normal",
        contexts: ["page"]
    })
});

chrome.contextMenus.onClicked.addListener(async function(info, tab) {
    console.log("Clicked on: ", info);
    if (info.menuItemId !== CTX_TOGGLE_ID) { return; }
    if (!tab.url || !tab.id || tab.id === chrome.tabs.TAB_ID_NONE) {
        console.error("Invalid tab");
        return;
    }

    const url = new URL(tab.url);
    const key = `${BLACKLIST_KEY_PREFIX}:${url.hostname}`;

    // Check if the url is blacklisted:
    const result = await chrome.storage.local.get(key);
    const blacklisted = result[key] === true;

    const injection = {
        target: { tabId: tab.id },
        css: DISABLE_DARK_MODE_CSS
    }

    if (blacklisted) {
        await chrome.storage.local.remove(key);
        await chrome.scripting.removeCSS(injection);
    } else {
        await chrome.storage.local.set({ [key]: true });
        await chrome.scripting.insertCSS(injection);
    }
})

chrome.webNavigation.onCompleted.addListener(async function(details) {
    const url = new URL(details.url);
    const key = `${BLACKLIST_KEY_PREFIX}:${url.hostname}`;

    const result = await chrome.storage.local.get(key);
    const blacklisted = result[key] === true;

    if (!blacklisted) { return; }

    const injection = {
        target: { tabId: details.tabId },
        css: DISABLE_DARK_MODE_CSS
    }
    await chrome.scripting.insertCSS(injection);
})