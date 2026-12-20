import type { ErrorRequestHandler } from 'express';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const status =
    typeof err?.status === 'number' && err.status >= 400 && err.status < 600
      ? err.status
      : 500;

  const message =
    status < 500 && typeof err?.message === 'string'
      ? err.message
      : 'An unexpected server error occurred.';

  res.status(status).json({ error: message });
};
