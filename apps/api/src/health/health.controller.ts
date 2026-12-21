import type { Pool } from 'pg';
import { HealthService, type DependencyCheck, type ReadinessStatus } from '@doctest-forge/platform';
import type { ResponseLike } from '../common/http-types.js';

export interface HealthControllerOptions {
  database?: Pool;
  dependencies?: readonly DependencyCheck[];
  now?: () => Date;
  timeoutMs?: number;
}

/** Liveness and readiness endpoints with dependency states but no secrets. */
export class HealthController {
  private readonly health: HealthService;

  constructor(options: HealthControllerOptions = {}) {
    const dependencies = [...(options.dependencies ?? [])];
    if (options.database) {
      const pool = options.database;
      dependencies.push({
        name: 'database',
        check: async () => {
          try {
            await pool.query('select 1');
            return 'ok';
          } catch {
            return 'unavailable';
          }
        },
      });
    }
    this.health = new HealthService({
      dependencies,
      now: options.now,
      timeoutMs: options.timeoutMs,
    });
  }

  liveness(): ResponseLike {
    return { status: 200, body: this.health.checkLiveness() };
  }

  async readiness(): Promise<ResponseLike> {
    const readiness: ReadinessStatus = await this.health.checkReadiness();
    return {
      status: readiness.status === 'ok' ? 200 : 503,
      body: {
        status: readiness.status,
        checkedAt: readiness.checkedAt,
        dependencies: readiness.dependencies,
      },
    };
  }
}
