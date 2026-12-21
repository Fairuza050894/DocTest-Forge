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
  it('validates page metadata bounds for externally supplied pages', () => {
    const page = { data: ['a'], pagination: { page: 1, pageSize: 20, totalItems: 1, totalPages: 1 } };
    expect(PageSchema(z.string()).safeParse(page).success).toBe(true);
    expect(PageSchema(z.string()).safeParse({ ...page, pagination: { ...page.pagination, pageSize: 0 } }).success).toBe(false);
    expect(PageSchema(z.string()).safeParse({ ...page, pagination: { ...page.pagination, totalItems: -1 } }).success).toBe(false);
  });
});
