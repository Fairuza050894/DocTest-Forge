import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ListPageQuerySchema, PageSchema } from './pagination.js';

describe('pagination contracts', () => {
  it('accepts bounded integer query values only and rejects coercible strings', () => {
    expect(ListPageQuerySchema.parse({ page: 2, pageSize: 50 })).toEqual({ page: 2, pageSize: 50 });
    for (const query of [{ page: '2', pageSize: 20 }, { page: 0, pageSize: 20 }, { page: 1, pageSize: 101 }, { page: 1.5, pageSize: 20 }]) {
      expect(ListPageQuerySchema.safeParse(query).success).toBe(false);
    }
  });
  it('rejects inconsistent page totals', () => {
    expect(PageSchema(z.string()).safeParse({ data: [], pagination: { page: 1, pageSize: 20, totalItems: 21, totalPages: 1 } }).success).toBe(false);
  });
});
