export class LiveChecker {
  constructor(mode = 'mock') {
    // modes: 'mock', 'manual', 'production'
    this.mode = mode;
  }

  setMode(mode) {
    this.mode = mode;
  }

  async checkLiveStatus() {
    switch (this.mode) {
      case 'mock':
        return this._mockCheck();
      case 'manual':
        // manual mode returns true once when triggered
        return {
          isLive: true,
          title: "The WAN Show - LIVE (Manual Test)",
          startedAt: new Date().toISOString(),
          source: 'manual'
        };
      case 'production':
        return this._productionCheck();
      default:
        return { isLive: false };
    }
  }

  async _mockCheck() {
    // In mock mode, we pretend WAN show is live on Friday nights (Pacific Time)
    // Or just 10% chance randomly for testing if not Friday
    const now = new Date();
    const day = now.getDay(); // 0 = Sun, 5 = Fri
    const hour = now.getHours(); // 0-23

    // Friday night simulation (roughly 5 PM - 10 PM)
    if (day === 5 && hour >= 17 && hour <= 22) {
      return {
        isLive: true,
        title: "The WAN Show - LIVE (Mock Friday)",
        startedAt: new Date().toISOString(),
        source: 'mock'
      };
    }

    // Random chance for testing during the week
    const isRandomlyLive = Math.random() < 0.1;
    if (isRandomlyLive) {
      return {
        isLive: true,
        title: "The WAN Show - LIVE (Mock Random)",
        startedAt: new Date().toISOString(),
        source: 'mock'
      };
    }

    return { isLive: false };
  }

  async _productionCheck() {
    // Placeholder for future YouTube API or scraping logic
    // This requires host permissions to 'https://www.youtube.com/*' or a dedicated API server.
    // For MV3, fetching a public API endpoint is best.
    console.warn("Production live checker not fully implemented. Returning offline.");
    return { isLive: false, source: 'production' };
  }
}

export const liveChecker = new LiveChecker('mock');
