import { storage } from './storage.js';
import { liveChecker } from './liveChecker.js';
import { notifications } from './notifications.js';

const ALARM_NAME = 'wan_show_live_checker';

async function setupAlarm() {
  const state = await storage.getState();
  if (state.settings.liveWatcherEnabled) {
    const interval = state.settings.liveCheckIntervalMinutes || 5;
    await chrome.alarms.create(ALARM_NAME, { periodInMinutes: interval });
    console.log(`[WAN Show Bingo] Live checker alarm set to run every ${interval} minutes.`);
  } else {
    await chrome.alarms.clear(ALARM_NAME);
    console.log(`[WAN Show Bingo] Live checker alarm cleared.`);
  }
}

// On Extension Install/Update
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    await storage.getState(); // Will populate DEFAULT_STATE
  }
  await setupAlarm();

  // Initialize the action badge to blank initially
  chrome.action.setBadgeText({ text: '' });
});

// Alarm Trigger
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME) {
    await performLiveCheck();
  }
});

// Messages from UI
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'UPDATE_LIVE_WATCHER') {
    setupAlarm().then(() => sendResponse({ success: true }));
    return true; // Keep the message channel open for async response
  } else if (message.action === 'TEST_LIVE_NOTIFICATION') {
    testLiveNotification().then(() => sendResponse({ success: true }));
    return true; // Keep the message channel open for async response
  }
});

// Core logic for checking live status
async function performLiveCheck() {
  console.log(`[WAN Show Bingo] Performing background live check...`);
  const state = await storage.getState();

  // Choose the mode - for MVP mock is default, but you'd swap this to 'production' later
  liveChecker.setMode('mock');

  const status = await liveChecker.checkLiveStatus();

  await handleLiveStatusResult(state, status);
}

async function testLiveNotification() {
  console.log(`[WAN Show Bingo] Testing live notification...`);
  const state = await storage.getState();

  liveChecker.setMode('manual');
  const status = await liveChecker.checkLiveStatus();

  await handleLiveStatusResult(state, status, true);
}

async function handleLiveStatusResult(state, status, forceNotify = false) {
  const wasLive = state.live.lastKnownStatus;
  const isNowLive = status.isLive;

  if (isNowLive) {
    chrome.action.setBadgeText({ text: 'LIVE' });
    chrome.action.setBadgeBackgroundColor({ color: '#f97316' });
  } else {
    chrome.action.setBadgeText({ text: '' });
  }

  // State Transition: Offline -> Live
  if ((isNowLive && !wasLive) || forceNotify) {
    state.live.lastKnownStatus = true;

    if (!forceNotify) {
      state.stats.liveSessionsDetected = (state.stats.liveSessionsDetected || 0) + 1;
    }

    const notificationId = await notifications.sendLiveNotification(
      status.title,
      "Grab a bingo card and tune in!"
    );

    state.live.lastNotificationSessionId = notificationId;
    await storage.saveState(state);

  }
  // State Transition: Live -> Offline
  else if (!isNowLive && wasLive) {
    state.live.lastKnownStatus = false;
    await storage.saveState(state);
  }
}
