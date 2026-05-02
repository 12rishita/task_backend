function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.originalUrl}` });
}

function errorHandler(error, req, res, next) {
  const statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : error.statusCode || 500;
  res.status(statusCode).json({
    error: error.message || "Server error.",
  });
}

module.exports = {
  errorHandler,
  notFound,
};
