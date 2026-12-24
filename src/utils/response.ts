import type { Response } from 'express';

// Standard success envelope shared by every endpoint ({ success, message, data })
export function sendSuccess(
  res: Response,
  data?: unknown,
  message = 'Operation successful',
  statusCode = 200,
): Response {
  return res.status(statusCode).json({
    success: true,
    message,
    data: data ?? {},
  });
}
