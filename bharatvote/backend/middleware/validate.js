const { ApiError } = require('./errorHandler');

class ApiErrorLocal extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Validate req.body against a Zod schema.
 */
function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      const firstMessage = issues[0]?.message || 'Invalid request payload';
      const ErrorClass = ApiError || ApiErrorLocal;
      return next(new ErrorClass(400, firstMessage, issues));
    }
    req.body = parsed.data;
    return next();
  };
}

module.exports = {
  validateBody,
};
