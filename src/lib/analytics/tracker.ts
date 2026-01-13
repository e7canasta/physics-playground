/**
 * Analytics Tracker
 *
 * Simple event tracking system for game analytics.
 * In development: logs to console
 * In production: can be connected to analytics services (Mixpanel, Amplitude, etc.)
 *
 * Usage:
 * ```typescript
 * track('level_started', { levelId: 1, difficulty: 'easy' });
 * track('level_completed', { levelId: 1, stars: 3, attempts: 2 });
 * track('command_executed', { command: 'add a circle', success: true });
 * ```
 */

export interface AnalyticsEvent {
  name: string;
  properties: Record<string, any>;
  timestamp: number;
  sessionId: string;
}

class AnalyticsTracker {
  private events: AnalyticsEvent[] = [];
  private sessionId: string;
  private enabled = true;

  constructor() {
    // Generate session ID
    this.sessionId = this.generateSessionId();

    // Track session start
    this.track('session_started', {
      userAgent: navigator.userAgent,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Track an event.
   */
  track(eventName: string, properties: Record<string, any> = {}): void {
    if (!this.enabled) return;

    const event: AnalyticsEvent = {
      name: eventName,
      properties,
      timestamp: Date.now(),
      sessionId: this.sessionId,
    };

    // Store event
    this.events.push(event);

    // Keep last 1000 events
    if (this.events.length > 1000) {
      this.events.shift();
    }

    // Log in development
    if (import.meta.env.DEV) {
      console.log(
        `%c📊 Analytics:%c ${eventName}`,
        'color: #3B82F6; font-weight: bold',
        'color: inherit; font-weight: normal',
        properties
      );
    }

    // Send to analytics service in production
    if (import.meta.env.PROD) {
      this.sendToService(event);
    }
  }

  /**
   * Send event to analytics service.
   * Override this to integrate with your analytics platform.
   */
  private sendToService(event: AnalyticsEvent): void {
    // Example: Mixpanel
    // mixpanel.track(event.name, event.properties);

    // Example: Amplitude
    // amplitude.track(event.name, event.properties);

    // Example: Custom backend
    // fetch('/api/analytics', {
    //   method: 'POST',
    //   body: JSON.stringify(event)
    // });

    // For now, just log
    console.debug('[Analytics]', event.name, event.properties);
  }

  /**
   * Get all tracked events.
   */
  getEvents(): AnalyticsEvent[] {
    return [...this.events];
  }

  /**
   * Get events by name.
   */
  getEventsByName(name: string): AnalyticsEvent[] {
    return this.events.filter(e => e.name === name);
  }

  /**
   * Clear all events.
   */
  clear(): void {
    this.events = [];
  }

  /**
   * Enable/disable tracking.
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Get session ID.
   */
  getSessionId(): string {
    return this.sessionId;
  }

  /**
   * Generate a session ID.
   */
  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Export events as JSON.
   */
  exportEvents(): string {
    return JSON.stringify({
      sessionId: this.sessionId,
      events: this.events,
      exportedAt: new Date().toISOString(),
    }, null, 2);
  }

  /**
   * Get event summary stats.
   */
  getSummary(): AnalyticsSummary {
    const summary: AnalyticsSummary = {
      totalEvents: this.events.length,
      sessionDuration: 0,
      eventCounts: {},
      firstEvent: null,
      lastEvent: null,
    };

    if (this.events.length === 0) {
      return summary;
    }

    // Calculate session duration
    const first = this.events[0];
    const last = this.events[this.events.length - 1];
    summary.firstEvent = new Date(first.timestamp).toISOString();
    summary.lastEvent = new Date(last.timestamp).toISOString();
    summary.sessionDuration = (last.timestamp - first.timestamp) / 1000; // seconds

    // Count events by name
    for (const event of this.events) {
      summary.eventCounts[event.name] = (summary.eventCounts[event.name] || 0) + 1;
    }

    return summary;
  }

  /**
   * Print summary to console.
   */
  printSummary(): void {
    const summary = this.getSummary();

    console.log('%c════════════════════════════════════════════════', 'color: #6B7280');
    console.log('%c  Analytics Summary', 'color: #3B82F6; font-size: 14px; font-weight: bold');
    console.log('%c════════════════════════════════════════════════', 'color: #6B7280');

    console.log(`\nSession ID: ${this.sessionId}`);
    console.log(`Total Events: ${summary.totalEvents}`);
    console.log(`Session Duration: ${summary.sessionDuration.toFixed(1)}s`);

    if (summary.firstEvent && summary.lastEvent) {
      console.log(`First Event: ${summary.firstEvent}`);
      console.log(`Last Event: ${summary.lastEvent}`);
    }

    console.log('\nEvent Counts:');
    console.table(summary.eventCounts);

    console.log('%c════════════════════════════════════════════════\n', 'color: #6B7280');
  }
}

interface AnalyticsSummary {
  totalEvents: number;
  sessionDuration: number;
  eventCounts: Record<string, number>;
  firstEvent: string | null;
  lastEvent: string | null;
}

/**
 * Global analytics instance.
 */
export const analytics = new AnalyticsTracker();

/**
 * Convenience function for tracking events.
 */
export function track(eventName: string, properties: Record<string, any> = {}): void {
  analytics.track(eventName, properties);
}

/**
 * Common game events (type-safe helpers).
 */
export const GameEvents = {
  levelStarted: (levelId: number, levelTitle: string) => {
    track('level_started', { levelId, levelTitle });
  },

  levelCompleted: (levelId: number, stars: number, attempts: number, duration: number) => {
    track('level_completed', { levelId, stars, attempts, duration });
  },

  levelFailed: (levelId: number, reason: string) => {
    track('level_failed', { levelId, reason });
  },

  commandExecuted: (command: string, success: boolean, error?: string) => {
    track('command_executed', { command, success, error });
  },

  commandParsed: (command: string, actionCount: number) => {
    track('command_parsed', { command, actionCount });
  },

  simulationStarted: (levelId: number, actionCount: number) => {
    track('simulation_started', { levelId, actionCount });
  },

  simulationReset: (levelId: number) => {
    track('simulation_reset', { levelId });
  },

  errorOccurred: (error: string, context: string) => {
    track('error_occurred', { error, context });
  },

  performanceIssue: (category: string, duration: number, budget: number) => {
    track('performance_issue', { category, duration, budget });
  },
} as const;

// Expose to dev console
if (import.meta.env.DEV) {
  (window as any).analytics = analytics;
  (window as any).printAnalytics = () => analytics.printSummary();
  console.log(
    '%c🔧 Analytics available:%c\n' +
    '  window.analytics - Analytics tracker\n' +
    '  printAnalytics() - Print analytics summary',
    'color: #3B82F6; font-weight: bold',
    'color: inherit; font-weight: normal'
  );
}
