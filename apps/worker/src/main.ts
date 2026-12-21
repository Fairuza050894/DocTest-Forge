import { loadConfig } from '@doctest-forge/config';
import { InProcessWorkflowRunner } from '@doctest-forge/platform';
import { WorkerRuntime } from './worker-runtime.js';

const config = loadConfig(process.env);
const runtime = new WorkerRuntime({ workflows: new InProcessWorkflowRunner() });
const startup = await runtime.startup();
if (!startup.ready) {
  console.error('worker dependencies are not ready');
  process.exitCode = 1;
} else {
  console.log(`worker ready in ${config.nodeEnv}`);
}
