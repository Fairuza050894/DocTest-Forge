import {
  HealthResponseSchema,
  type HealthResponse,
} from '@doctest-forge/contracts';

export type HealthStatus = HealthResponse['status'];
export type DependencyState = 'ok' | 'degraded' | 'unavailable';

export interface DependencyCheck {
  name: string;
  check(): Promise<DependencyState> | DependencyState;
}

export interface ReadinessStatus {
  status: HealthStatus;
  checkedAt: string;
  dependencies: Record<string, DependencyState>;
}

export interface HealthServiceOptions {
  dependencies?: readonly DependencyCheck[];
  now?: () => Date;
  /** Per-dependency timeout so readiness cannot hang on a dead dependency. */
  timeoutMs?: number;
}

/**
 * Liveness is a pure process check; readiness probes dependencies. Diagnostics
 * contain only dependency names and states, never connection strings, error
 * messages, or secrets.
 */
export class HealthService {
  private readonly dependencies: readonly DependencyCheck[];
  private readonly now: () => Date;
  private readonly timeoutMs: number;

  constructor(options: HealthServiceOptions = {}) {
    this.dependencies = options.dependencies ?? [];
    this.now = options.now ?? (() => new Date());
    this.timeoutMs = options.timeoutMs ?? 2000;
  }

  checkLiveness(): { status: 'ok'; checkedAt: string } {
    return { status: 'ok', checkedAt: this.now().toISOString() };
  }

  async checkReadiness(): Promise<ReadinessStatus> {
    const dependencies: Record<string, DependencyState> = {};
    await Promise.all(
      this.dependencies.map(async (dependency) => {
        dependencies[dependency.name] = await this.checkOne(dependency);
      }),
    );
    const states = Object.values(dependencies);
    const status: HealthStatus = states.includes('unavailable')
      ? 'unavailable'
      : states.includes('degraded')
        ? 'degraded'
        : 'ok';
    return { status, checkedAt: this.now().toISOString(), dependencies };
  }

  async checkReadyResponse(): Promise<HealthResponse> {
    const readiness = await this.checkReadiness();
    return HealthResponseSchema.parse(readiness);
  }

  private async checkOne(dependency: DependencyCheck): Promise<DependencyState> {
    try {
      return await Promise.race([
        Promise.resolve(dependency.check()),
        new Promise<DependencyState>((resolve) =>
          setTimeout(() => resolve('unavailable'), this.timeoutMs).unref(),
        ),
      ]);
    } catch {
      return 'unavailable';
    }
  }
}
