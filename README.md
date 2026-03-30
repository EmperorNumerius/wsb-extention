# WAN Show Bingo Live - Chrome Extension

A lightweight, Manifest V3 Chrome extension inspired by the [WanShowBingo web app](https://beta.wanshow.bingo/). It lets users play WAN Show bingo during the show directly from a popup or Chrome's side panel. It also includes an optional background live watcher to remind you when the show goes live.

## Features

- **5x5 Bingo Grid:** Complete with a free space and randomized tiles from three different packs (Classic, Chaos, and General LTT).
- **Persistent State:** Game progress, settings, and stats are saved using `chrome.storage.local`.
- **Side Panel Support:** Play the game persistently while browsing other tabs via Chrome's Side Panel feature.
- **Live Watcher:** Optionally receive a browser notification when the WAN Show goes live. (Currently implemented with a mock/manual test adapter for the MVP).
- **Compact & Dark Mode Design:** Inspired by LTT energy with clear visual highlights for winning lines.

## How to Load in Chrome

1. Clone or download this repository to your computer.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** using the toggle in the top right corner.
4. Click the **Load unpacked** button.
5. Select the folder containing this extension's code (where `manifest.json` is located).
6. The extension is now installed! You can pin it to your toolbar for easy access.

## Permissions Explained

- **`storage`**: Used to save your current bingo card, marked tiles, user settings, and statistics securely within the browser. We do not use `localStorage` to ensure compatibility with Manifest V3 service workers.
- **`notifications`**: Required to display desktop notifications when the Live Watcher detects the stream is live.
- **`alarms`**: Used by the background service worker to periodically check the live status without needing to stay awake constantly.
- **`sidePanel`**: Allows the extension to run continuously in Chrome's side panel for uninterrupted gameplay while browsing.

## Live Watcher System

The Live Watcher runs in the background using `chrome.alarms`. It polls every 1, 5, or 15 minutes based on your settings.

### Current Implementation (Mock Mode)

By default, the MVP uses a `mock` adapter. It will simulate a live broadcast randomly 10% of the time during polling, or if the current day is Friday between 5 PM and 10 PM. You can also manually trigger a live notification from the extension's settings panel by clicking "Test Live Notification".

### Switching to Production Mode

To implement an actual YouTube stream detector:
1. Open `liveChecker.js`.
2. Find `_productionCheck()` and implement your YouTube API polling or RSS parsing logic.
3. In `background.js`, locate the `performLiveCheck()` function and change `liveChecker.setMode('mock')` to `liveChecker.setMode('production')`.
4. Update `manifest.json` to include any necessary host permissions (e.g., `*://www.youtube.com/*`) if you add fetch logic.

## Known Limitations

- **Production Live Source:** The true YouTube integration is not baked into this MVP to avoid brittle scraping and unnecessary host permissions out of the box.
- **Synchronous Audio Context:** The bingo mark sound effect creates a tiny web audio oscillator. If triggered rapidly, it might sound repetitive.

---
*Disclaimer: This is a fan-made project and is not affiliated with Linus Media Group.*
