import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { User } from '../models/user.model.js';
import { loginSchema, registerSchema } from '../schemas/auth.schema.js';
import { asyncHandler } from '../utils/async-handler.js';
import { HttpError } from '../utils/http-error.js';
import { validate } from '../utils/validation.js';

const issueToken = (user) => jwt.sign(
  { sub: user.id },
  env.jwtSecret,
  { expiresIn: env.jwtExpiresIn },
);

export const register = asyncHandler(async (req, res) => {
  const input = validate(registerSchema, req.body);
  const user = await User.create(input);
  res.status(201).json({ user, token: issueToken(user) });
});

export const login = asyncHandler(async (req, res) => {
  const input = validate(loginSchema, req.body);
  const user = await User.findOne({ email: input.email }).select('+password');
  if (!user || !(await user.comparePassword(input.password))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  res.json({ user, token: issueToken(user) });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

export const updateMe = asyncHandler(async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    email: z.email().transform((value) => value.toLowerCase()).optional(),
  }).refine((value) => Object.keys(value).length > 0, 'Provide a name or email.');
  const input = validate(schema, req.body);
  Object.assign(req.user, input);
  await req.user.save();
  res.json({ user: req.user });
});
