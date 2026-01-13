/**
 * Performance Budget System
 *
 * Tracks frame timing and reports when systems exceed their budget.
 * Target: 60fps = 16.67ms per frame
 *
 * Usage:
 * ```typescript
 * const budget = new PerformanceBudget();
 *
 * budget.startFrame();
 * budget.measure('physics', () => physics.update());
 * budget.measure('rendering', () => render());
 * budget.endFrame();
 *
 * // In dev console
 * budget.printReport();
 * ```
 */

export interface PerformanceReport {
  averages: Record<string, number>;
  p95: Record<string, number>;
  p99: Record<string, number>;
  exceedances: Record<string, number>;
  fps: {
    current: number;
    average: number;
    min: number;
    max: number;
  };
}

interface BudgetCategory {
  name: string;
  budget: number; // milliseconds
  color: string;  // for console styling
}

export class PerformanceBudget {
  private readonly TARGET_FPS = 60;
  private readonly FRAME_BUDGET = 1000 / this.TARGET_FPS; // 16.67ms

  private readonly categories: Record<string, BudgetCategory> = {
    physics: { name: 'Physics', budget: 8, color: '#3B82F6' },
    gameLogic: { name: 'Game Logic', budget: 2, color: '#10B981' },
    rendering: { name: 'Rendering', budget: 3, color: '#F59E0B' },
    react: { name: 'React', budget: 2, color: '#8B5CF6' },
    overhead: { name: 'Overhead', budget: 1.67, color: '#6B7280' },
    tick: { name: 'Tick Counter', budget: 0.1, color: '#06B6D4' },
    'command-queue': { name: 'Command Queue', budget: 1, color: '#EC4899' },
  };

  private measurements: Map<string, number[]> = new Map();
  private frameTimes: number[] = [];
  private frameStartTime = 0;
  private lastFrameTime = 0;
  private enabled = true;

  constructor() {
    // Initialize measurement arrays
    for (const key of Object.keys(this.categories)) {
      this.measurements.set(key, []);
    }
  }

  /**
   * Start timing a new frame.
   */
  startFrame(): void {
    if (!this.enabled) return;
    this.frameStartTime = performance.now();
  }

  /**
   * Measure a category's execution time.
   */
  measure<T>(category: keyof typeof this.categories, fn: () => T): T {
    if (!this.enabled) {
      return fn();
    }

    const start = performance.now();
    const result = fn();
    const duration = performance.now() - start;

    // Record measurement
    const history = this.measurements.get(category) || [];
    history.push(duration);

    // Keep last 300 frames (5 seconds at 60fps)
    if (history.length > 300) {
      history.shift();
    }

    this.measurements.set(category, history);

    // Warn if over budget (only in dev)
    const budgetInfo = this.categories[category];
    if (budgetInfo && duration > budgetInfo.budget && import.meta.env.DEV) {
      console.warn(
        `⚠️ %c${budgetInfo.name}%c exceeded budget: %c${duration.toFixed(2)}ms%c / %c${budgetInfo.budget}ms`,
        `color: ${budgetInfo.color}; font-weight: bold`,
        'color: inherit; font-weight: normal',
        'color: #EF4444; font-weight: bold',
        'color: inherit; font-weight: normal',
        `color: ${budgetInfo.color}; font-weight: bold`
      );
    }

    return result;
  }

  /**
   * End frame timing.
   */
  endFrame(): void {
    if (!this.enabled) return;

    const totalFrameTime = performance.now() - this.frameStartTime;
    this.frameTimes.push(totalFrameTime);

    // Keep last 300 frames
    if (this.frameTimes.length > 300) {
      this.frameTimes.shift();
    }

    // Warn if frame dropped
    if (totalFrameTime > this.FRAME_BUDGET && import.meta.env.DEV) {
      console.warn(
        `🔴 Frame dropped! %c${totalFrameTime.toFixed(2)}ms%c / %c${this.FRAME_BUDGET.toFixed(2)}ms`,
        'color: #EF4444; font-weight: bold',
        'color: inherit; font-weight: normal',
        'color: #10B981; font-weight: bold'
      );
    }

    this.lastFrameTime = totalFrameTime;
  }

  /**
   * Get current frame time.
   */
  getCurrentFrameTime(): number {
    return this.lastFrameTime;
  }

  /**
   * Get current FPS estimate.
   */
  getCurrentFPS(): number {
    if (this.frameTimes.length === 0) return 0;
    const avgFrameTime = this.frameTimes[this.frameTimes.length - 1];
    return avgFrameTime > 0 ? 1000 / avgFrameTime : 0;
  }

  /**
   * Get performance report.
   */
  getReport(): PerformanceReport {
    const report: PerformanceReport = {
      averages: {},
      p95: {},
      p99: {},
      exceedances: {},
      fps: {
        current: this.getCurrentFPS(),
        average: 0,
        min: 0,
        max: 0,
      },
    };

    // Process category measurements
    for (const [category, history] of this.measurements.entries()) {
      if (history.length === 0) continue;

      const sorted = [...history].sort((a, b) => a - b);
      const avg = history.reduce((a, b) => a + b, 0) / history.length;
      const p95 = sorted[Math.floor(sorted.length * 0.95)] || 0;
      const p99 = sorted[Math.floor(sorted.length * 0.99)] || 0;

      const budgetInfo = this.categories[category as keyof typeof this.categories];
      const exceedances = history.filter(v => v > budgetInfo.budget).length;
      const exceedanceRate = (exceedances / history.length) * 100;

      report.averages[category] = avg;
      report.p95[category] = p95;
      report.p99[category] = p99;
      report.exceedances[category] = exceedanceRate;
    }

    // Process FPS metrics
    if (this.frameTimes.length > 0) {
      const fpsSamples = this.frameTimes.map(ft => ft > 0 ? 1000 / ft : 0);
      report.fps.average = fpsSamples.reduce((a, b) => a + b, 0) / fpsSamples.length;
      report.fps.min = Math.min(...fpsSamples);
      report.fps.max = Math.max(...fpsSamples);
    }

    return report;
  }

  /**
   * Print formatted report to console.
   */
  printReport(): void {
    const report = this.getReport();

    console.log('%c════════════════════════════════════════════════', 'color: #6B7280');
    console.log('%c  Performance Budget Report', 'color: #3B82F6; font-size: 14px; font-weight: bold');
    console.log('%c════════════════════════════════════════════════', 'color: #6B7280');

    // FPS section
    console.log('\n%c📊 Frame Rate:', 'color: #10B981; font-weight: bold');
    console.table({
      Current: `${report.fps.current.toFixed(1)} fps`,
      Average: `${report.fps.average.toFixed(1)} fps`,
      Min: `${report.fps.min.toFixed(1)} fps`,
      Max: `${report.fps.max.toFixed(1)} fps`,
      Target: `${this.TARGET_FPS} fps`,
    });

    // Budget breakdown
    console.log('\n%c⏱️  Budget Breakdown:', 'color: #F59E0B; font-weight: bold');

    const tableData: Record<string, any> = {};

    for (const [key, category] of Object.entries(this.categories)) {
      const avg = report.averages[key];
      const p95 = report.p95[key];
      const p99 = report.p99[key];
      const exceedance = report.exceedances[key];

      if (avg !== undefined) {
        const withinBudget = avg <= category.budget;
        const status = withinBudget ? '✅' : '❌';

        tableData[category.name] = {
          'Avg': `${avg.toFixed(2)}ms`,
          'P95': `${p95.toFixed(2)}ms`,
          'P99': `${p99.toFixed(2)}ms`,
          'Budget': `${category.budget}ms`,
          'Over Budget': `${exceedance.toFixed(1)}%`,
          'Status': status,
        };
      }
    }

    console.table(tableData);

    // Total frame budget usage
    const totalAvg = Object.values(report.averages).reduce((a, b) => a + b, 0);
    const budgetUsage = (totalAvg / this.FRAME_BUDGET) * 100;

    console.log('\n%c🎯 Total Frame Budget:', 'color: #8B5CF6; font-weight: bold');
    console.log(
      `  ${totalAvg.toFixed(2)}ms / ${this.FRAME_BUDGET.toFixed(2)}ms ` +
      `(${budgetUsage.toFixed(1)}% used)`
    );

    if (budgetUsage > 100) {
      console.log('  %c⚠️ WARNING: Frame budget exceeded!', 'color: #EF4444; font-weight: bold');
    } else if (budgetUsage > 80) {
      console.log('  %c⚡ Close to budget limit', 'color: #F59E0B; font-weight: bold');
    } else {
      console.log('  %c✅ Within budget', 'color: #10B981; font-weight: bold');
    }

    console.log('%c════════════════════════════════════════════════\n', 'color: #6B7280');
  }

  /**
   * Reset all measurements.
   */
  reset(): void {
    this.measurements.clear();
    this.frameTimes = [];

    for (const key of Object.keys(this.categories)) {
      this.measurements.set(key, []);
    }
  }

  /**
   * Enable/disable performance monitoring.
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Check if monitoring is enabled.
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Get summary stats for display in UI.
   */
  getSummary(): {
    fps: number;
    frameTime: number;
    budgetUsage: number;
  } {
    const report = this.getReport();
    const totalAvg = Object.values(report.averages).reduce((a, b) => a + b, 0);
    const budgetUsage = (totalAvg / this.FRAME_BUDGET) * 100;

    return {
      fps: report.fps.current,
      frameTime: this.lastFrameTime,
      budgetUsage,
    };
  }
}

/**
 * Global instance for convenience.
 * Can be accessed from dev console: window.perfBudget
 */
export const perfBudget = new PerformanceBudget();

// Expose to dev console
if (import.meta.env.DEV) {
  (window as any).perfBudget = perfBudget;
  (window as any).printPerf = () => perfBudget.printReport();
  console.log(
    '%c🔧 Dev Tools Available:%c\n' +
    '  window.perfBudget - Performance monitor\n' +
    '  printPerf() - Print performance report',
    'color: #3B82F6; font-weight: bold',
    'color: inherit; font-weight: normal'
  );
}
