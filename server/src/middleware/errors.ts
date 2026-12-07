import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string>) {
    super(message);
  }
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const errors: Record<string, string> = {};
    for (const i of err.issues) {
      const key = i.path.join('.') || '_';
      if (!errors[key]) errors[key] = i.message;
    }
    return res.status(400).json({ message: 'Проверьте правильность заполнения полей', errors });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, errors: err.errors });
  }
  console.error(err);
  res.status(500).json({ message: 'Внутренняя ошибка сервера' });
};
