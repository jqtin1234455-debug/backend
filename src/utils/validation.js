import { HttpError } from './http-error.js';

export const validate = (schema, input) => {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new HttpError(400, 'Validation failed.', result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })));
  }
  return result.data;
};
