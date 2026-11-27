import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { HttpError } from '../utils/http-error.js';

export const notFound = (req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
};

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed.',
      details: error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    res.status(400).json({ error: 'Invalid resource identifier.' });
    return;
  }

  if (error?.code === 11000) {
    res.status(409).json({ error: 'A record with that value already exists.' });
    return;
  }

  if (error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large') {
    res.status(error.status ?? 400).json({
      error: error.type === 'entity.too.large' ? 'Request body is too large.' : 'Invalid JSON body.',
    });
    return;
  }

  const status = error instanceof HttpError ? error.status : 500;
  const response = { error: status === 500 ? 'Internal server error.' : error.message };
  if (error instanceof HttpError && error.details) {
    response.details = error.details;
  }
  if (env.nodeEnv !== 'production' && status === 500) {
    response.debug = error.message;
  }

  if (status >= 500) {
    console.error(error);
  }
  res.status(status).json(response);
};
