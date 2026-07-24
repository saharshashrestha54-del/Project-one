

const PAGINATION = {
  
  MAX_LIMIT: 100,

DEFAULT_LIMIT: 50,

MIN_LIMIT: 1,

DEFAULT_PAGE: 1
};

function normalizePagination(page, limit) {
  
  const pageNum = Math.max(
    PAGINATION.DEFAULT_PAGE,
    parseInt(page) || PAGINATION.DEFAULT_PAGE
  );

let pageSize = parseInt(limit) || PAGINATION.DEFAULT_LIMIT;
  pageSize = Math.min(
    PAGINATION.MAX_LIMIT,
    Math.max(PAGINATION.MIN_LIMIT, pageSize)
  );

  return {
    page: pageNum,
    limit: pageSize,
    skip: (pageNum - 1) * pageSize
  };
}

function calculateTotalPages(total, pageSize) {
  return Math.max(1, Math.ceil(total / pageSize));
}

function buildPaginationMeta(page, limit, total) {
  const totalPages = calculateTotalPages(total, limit);
  
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1
  };
}

module.exports = {
  PAGINATION,
  normalizePagination,
  calculateTotalPages,
  buildPaginationMeta
};
