/**
 * Computes skip/take/actualPage from raw query params.
 * Ensures minimum of page=1 and dataPerPage=1.
 */
export function parsePaginationParams(
  page: number,
  dataPerPage: number
): { actualPage: number; take: number; skip: number } {
  const actualPage = Math.max(page, 1);
  const take = Math.max(dataPerPage, 1);
  const skip = (actualPage - 1) * take;
  return { actualPage, take, skip };
}

/**
 * Computes total pages given total record count and page size.
 * Always returns at least 1.
 */
export function calcTotalPages(total: number, take: number): number {
  return Math.max(Math.ceil(total / take), 1);
}
