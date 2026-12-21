const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

function notFound(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// Central error handler: every error ends up here and is sent back as
// { error: { message, details? } } with a sensible status code.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = 'Validation failed';
    details = Object.fromEntries(Object.entries(err.errors).map(([field, e]) => [field, e.message]));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.type === 'entity.parse.failed') {
    // Malformed JSON body sent by the client.
    status = 400;
    message = 'Request body is not valid JSON';
  }

  if (status >= 500) {
    // Log the real error on the server, but never send internal details
    // (stack traces, library messages) to the client.
    console.error(err);
    message = 'Internal server error';
    details = undefined;
  }

  res.status(status).json({ error: { message, ...(details && { details }) } });
}

module.exports = { notFound, errorHandler };
