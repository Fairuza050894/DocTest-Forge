import { z } from 'zod';

export const ListPageQuerySchema = z.strictObject({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});
export type ListPageQuery = z.infer<typeof ListPageQuerySchema>;

export const PaginationMetaSchema = z
  .strictObject({
    page: z.number().int().min(1),
    pageSize: z.number().int().min(1).max(100),
    totalItems: z.number().int().min(0),
    totalPages: z.number().int().min(0),
  })
  .refine(
    ({ totalItems, pageSize, totalPages }) => totalPages === Math.ceil(totalItems / pageSize),
    'totalPages must match totalItems and pageSize',
  );
export type PaginationMeta = z.infer<typeof PaginationMetaSchema>;

export const PageSchema = <T extends z.ZodType>(itemSchema: T) =>
  z.strictObject({
    data: z.array(itemSchema),
    pagination: PaginationMetaSchema,
  });

export type Page<T> = {
  data: T[];
  pagination: { page: number; pageSize: number; totalItems: number; totalPages: number };
};
