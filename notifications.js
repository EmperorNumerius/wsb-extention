export class NotificationService {
  constructor() {
    this.icons = {
      default: 'assets/icon128.png'
    };
  }

  async sendLiveNotification(title, message, iconUrl = this.icons.default) {
    const notificationId = `wan_show_live_${Date.now()}`;

    return new Promise((resolve) => {
      chrome.notifications.create(notificationId, {
        type: 'basic',
        iconUrl: iconUrl,
        title: title || 'WAN Show is LIVE!',
        message: message || "It's time to play WAN Show Bingo!",
        priority: 2,
        requireInteraction: true // Stays on screen until dismissed by the user
      }, (createdId) => {
        resolve(createdId);
      });
    });
  }

  clearNotification(notificationId) {
    if (notificationId) {
      chrome.notifications.clear(notificationId);
    }
  }
}

export const notifications = new NotificationService();
