import type { IngestionPipeline } from './ingestion-pipeline.js';
import type { ClaimedJob, JobQueue } from './job-queue.js';

export interface JobConsumerOptions {
  queue: Pick<JobQueue, 'claim' | 'heartbeat' | 'complete' | 'fail' | 'cancel'>;
  pipeline: { run(job: Parameters<IngestionPipeline['run']>[0], signal?: AbortSignal): ReturnType<IngestionPipeline['run']> };
  owner: string;
  leaseMs: number;
  maxAttempts?: number;
  idleDelayMs?: number;
}

export class JobConsumer {
  constructor(private readonly options: JobConsumerOptions) {
    if (!options.owner.trim() || options.leaseMs <= 0) throw new Error('invalid consumer lease');
  }

  async pollOnce(): Promise<boolean> {
    const job = await this.options.queue.claim(this.options.owner, this.options.leaseMs);
    if (!job) return false;
    await this.process(job);
    return true;
  }

  async run(signal: AbortSignal): Promise<void> {
    while (!signal.aborted) {
      if (await this.pollOnce()) continue;
      await new Promise<void>((resolve) => {
        if (signal.aborted) return resolve();
        const timer = setTimeout(resolve, this.options.idleDelayMs ?? 250);
        signal.addEventListener('abort', () => { clearTimeout(timer); resolve(); }, { once: true });
      });
    }
  }

  private async process(job: ClaimedJob): Promise<void> {
    let heartbeatTimer: ReturnType<typeof setInterval> | undefined;
    try {
      const controller = new AbortController();
      let current = true;
      heartbeatTimer = setInterval(() => {
        void this.options.queue.heartbeat(job.id, this.options.owner, this.options.leaseMs).then((alive) => {
          if (!alive) { current = false; controller.abort(); }
        }, () => { current = false; controller.abort(); });
      }, Math.max(1, Math.floor(this.options.leaseMs / 3)));
      const outcome = await this.options.pipeline.run(job, controller.signal);
      if (!current || controller.signal.aborted) return;
      if (outcome.state === 'succeeded') {
        await this.options.queue.complete(job.id, this.options.owner);
      } else {
        await this.options.queue.fail(job.id, this.options.owner, job.attempts, outcome.errorCode, this.options.maxAttempts ?? 3);
      }
    } catch (error) {
      await this.options.queue.fail(job.id, this.options.owner, job.attempts, error instanceof Error ? error.message : 'INGESTION_FAILED', this.options.maxAttempts ?? 3);
    } finally {
      if (heartbeatTimer) clearInterval(heartbeatTimer);
    }
  }
}

export { type ClaimedJob } from './job-queue.js';
