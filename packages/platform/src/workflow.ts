export interface WorkflowDefinition<TInput, TResult> {
  name: string;
  version: string;
  inputSchema?: { parse(input: unknown): TInput };
  run(input: TInput, context: WorkflowContext): Promise<TResult>;
}

export interface WorkflowContext {
  jobId: string;
  tenantId?: string;
  signal: AbortSignal;
}

export interface JobHandle<TResult = unknown> {
  id: string;
  definition: string;
  startedAt: string;
  result: Promise<TResult>;
  cancel(): Promise<void>;
}

export interface WorkflowRunner {
  start<TInput, TResult>(
    definition: WorkflowDefinition<TInput, TResult>,
    input: TInput,
  ): Promise<JobHandle<TResult>>;
}

export interface InProcessWorkflowRunnerOptions {
  now?: () => Date;
  idFactory?: () => string;
}

/**
 * Phase 0 in-process workflow adapter. Feature modules depend on this
 * interface, not on Temporal; a Temporal-backed runner can replace it without
 * touching callers.
 */
export class InProcessWorkflowRunner implements WorkflowRunner {
  private readonly now: () => Date;
  private readonly idFactory: () => string;
  private readonly controllers = new Map<string, AbortController>();

  constructor(options: InProcessWorkflowRunnerOptions = {}) {
    this.now = options.now ?? (() => new Date());
    this.idFactory = options.idFactory ?? (() => crypto.randomUUID());
  }

  async start<TInput, TResult>(
    definition: WorkflowDefinition<TInput, TResult>,
    input: TInput,
  ): Promise<JobHandle<TResult>> {
    if (!definition.name || !definition.version) {
      throw new Error('workflow definition requires name and version');
    }
    const parsed = definition.inputSchema ? definition.inputSchema.parse(input) : input;
    const id = this.idFactory();
    const controller = new AbortController();
    this.controllers.set(id, controller);
    const context: WorkflowContext = {
      jobId: id,
      signal: controller.signal,
      tenantId: (parsed as { tenantId?: string }).tenantId,
    };
    const result = definition.run(parsed, context).finally(() => {
      this.controllers.delete(id);
    });
    return {
      id,
      definition: `${definition.name}@${definition.version}`,
      startedAt: this.now().toISOString(),
      result,
      cancel: async () => {
        controller.abort();
      },
    };
  }

  runningJobs(): number {
    return this.controllers.size;
  }
}
