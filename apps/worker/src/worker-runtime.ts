import type { WorkflowRunner } from '@doctest-forge/platform';

export interface WorkerRuntimeOptions {
  workflows: WorkflowRunner;
  readinessChecks?: readonly (() => Promise<'ok' | 'degraded' | 'unavailable'>)[];
  logger?: (message: string, fields?: Record<string, unknown>) => void;
}

export interface WorkerStartupResult {
  ready: boolean;
  dependencies: Record<string, 'ok' | 'degraded' | 'unavailable'>;
}

/** Worker startup boundary: probes dependencies before accepting workflows. */
export class WorkerRuntime {
  private readonly options: WorkerRuntimeOptions;
  private started = false;

  constructor(options: WorkerRuntimeOptions) {
    this.options = options;
  }

  async startup(): Promise<WorkerStartupResult> {
    const checks = this.options.readinessChecks ?? [];
    const results = await Promise.all(
      checks.map(async (check, index) => {
        try {
          return [`dependency-${index + 1}`, await check()] as const;
        } catch {
          return [`dependency-${index + 1}`, 'unavailable'] as const;
        }
      }),
    );
    const dependencies = Object.fromEntries(results);
    const ready = Object.values(dependencies).every((state) => state === 'ok');
    this.started = ready;
    this.options.logger?.('worker startup', { ready, dependencies });
    return { ready, dependencies };
  }

  runner(): WorkflowRunner {
    if (!this.started) throw new Error('worker runtime has not started successfully');
    return this.options.workflows;
  }
}
