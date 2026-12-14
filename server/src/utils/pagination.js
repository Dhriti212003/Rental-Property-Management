const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

// Normalizes page/limit from a validated query object. Values are clamped so a
// caller can never request an unbounded or negative page size.
const getPagination = (query = {}) => {
  const pageValue = Number(query.page);
  const limitValue = Number(query.limit);

  const page =
    Number.isFinite(pageValue) && pageValue >= 1
      ? Math.floor(pageValue)
      : DEFAULT_PAGE;
  const limit =
    Number.isFinite(limitValue) && limitValue >= 1
      ? Math.min(Math.floor(limitValue), MAX_LIMIT)
      : DEFAULT_LIMIT;

  return { page, limit, skip: (page - 1) * limit };
};

const buildPaginationMeta = ({ page, limit, total }) => ({
  page,
  limit,
  total,
  totalPages: limit > 0 ? Math.ceil(total / limit) : 0,
  hasNextPage: page * limit < total,
  hasPreviousPage: page > 1,
});

// Escapes user-supplied text before it is used inside a RegExp, preventing a
// malformed or hostile search string from breaking the query.
const escapeRegex = (value = "") =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = {
  getPagination,
  buildPaginationMeta,
  escapeRegex,
  DEFAULT_LIMIT,
  MAX_LIMIT,
};
