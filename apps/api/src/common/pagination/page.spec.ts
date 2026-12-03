import { skipTake, toPage } from './page';

describe('pagination', () => {
  it('turns page and size into skip and take', () => {
    expect(skipTake({ page: 1, pageSize: 20 })).toEqual({ skip: 0, take: 20 });
    expect(skipTake({ page: 3, pageSize: 10 })).toEqual({ skip: 20, take: 10 });
  });

  it('rounds the page count up, and is 0 for no items', () => {
    expect(toPage([], 21, { page: 1, pageSize: 20 }).meta.totalPages).toBe(2);
    expect(toPage([], 0, { page: 1, pageSize: 20 }).meta).toEqual({
      page: 1,
      pageSize: 20,
      totalItems: 0,
      totalPages: 0,
    });
  });
});
