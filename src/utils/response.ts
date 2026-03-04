import type { Response } from 'express';

export interface MetaPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Meta {
  pagination?: MetaPagination | null;
  hasMore?: boolean;
}

export interface MetaOpts {
  page?: number;
  limit?: number;
  total?: number;
}

export function buildMeta(opts: MetaOpts = {}): Meta {
  const page = Math.max(1, Number(opts.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(opts.limit) || 10));
  const total = Math.max(0, Number(opts.total) || 0);
  const totalPages = Math.ceil(total / limit) || 1;
  const hasMore = page < totalPages;

  return {
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
    hasMore,
  };
}

const emptyMeta: Meta = {};

export function success(
  res: Response,
  data: unknown,
  message = 'Success',
  metaOpts: MetaOpts | null = null,
  status = 200
): void {
  const payload = {
    success: true,
    message: message || 'Success',
    data: data ?? null,
    meta: metaOpts ? buildMeta(metaOpts) : emptyMeta,
  };
  res.status(status).json(payload);
}

export function error(
  res: Response,
  message: string,
  status = 400,
  data: unknown = null
): void {
  const payload = {
    success: false,
    message: message || 'An error occurred',
    data: data ?? null,
    meta: emptyMeta,
  };
  res.status(status).json(payload);
}
