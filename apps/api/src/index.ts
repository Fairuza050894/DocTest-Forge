import { createServer, type Server } from 'node:http';
import { AuthController } from './auth/auth.controller.js';
import { ProjectsController } from './projects/projects.controller.js';
import {
  createApiServer,
  type ApiServerOptions,
  type RateLimitHook,
} from './common/http-app.js';

export { AuthController, ProjectsController, createApiServer };
export type { ApiServerOptions, RateLimitHook, Server };
export { createServer };
