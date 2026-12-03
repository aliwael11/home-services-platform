import type { PageQuery } from './page.query';

export interface PageMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface Page<T> {
  data: T[];
  meta: PageMeta;
}

export const skipTake = ({
  page,
  pageSize,
}: Pick<PageQuery, 'page' | 'pageSize'>) => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
});

export function toPage<T>(
  data: T[],
  totalItems: number,
  { page, pageSize }: Pick<PageQuery, 'page' | 'pageSize'>,
): Page<T> {
  return {
    data,
    meta: {
      page,
      pageSize,
      totalItems,
      totalPages: Math.ceil(totalItems / pageSize),
    },
  };
}
