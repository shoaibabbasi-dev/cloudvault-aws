export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, code = 'APP_ERROR', details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new AppError(400, message, 'BAD_REQUEST', details);

export const unauthorized = (message = 'Authentication required') =>
  new AppError(401, message, 'UNAUTHORIZED');

export const forbidden = (message = 'You do not have permission to access this resource') =>
  new AppError(403, message, 'FORBIDDEN');

export const notFound = (message = 'Resource not found') =>
  new AppError(404, message, 'NOT_FOUND');

export const conflict = (message: string) => new AppError(409, message, 'CONFLICT');

export const gone = (message: string) => new AppError(410, message, 'GONE');

export const payloadTooLarge = (message: string) =>
  new AppError(413, message, 'PAYLOAD_TOO_LARGE');

export const internalError = (message = 'Internal server error') =>
  new AppError(500, message, 'INTERNAL_ERROR');
