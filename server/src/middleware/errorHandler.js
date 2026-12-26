export function notFoundHandler(_req, res) {
  res.status(404).json({ error: 'Route not found.' });
}

export function errorHandler(err, _req, res, _next) {
  // Invalid JSON request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body.' });
  }

  // PostgreSQL invalid input syntax (e.g. non-numeric ID)
  if (err.code === '22P02') {
    return res.status(400).json({ error: 'Invalid input format.' });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error('Unhandled server error:', err);
  }

  return res.status(err.status || 500).json({
    error: err.status ? err.message : 'Something went wrong on the server. Please try again.',
  });
}
