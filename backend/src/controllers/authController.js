import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import getJwtConfig from '../config/jwt.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bcryptMaxPasswordBytes = 72;

const toSafeUser = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

export const register = async (request, response) => {
  const { name, email, password } = request.body ?? {};

  if (typeof name !== 'string' || !name.trim()) {
    return response.status(400).json({ status: 'error', message: 'Name is required.' });
  }

  if (typeof email !== 'string' || !emailPattern.test(email.trim())) {
    return response.status(400).json({ status: 'error', message: 'A valid email is required.' });
  }

  if (typeof password !== 'string') {
    return response.status(400).json({ status: 'error', message: 'Password is required.' });
  }

  const passwordBytes = Buffer.byteLength(password, 'utf8');
  if (passwordBytes < 8 || passwordBytes > bcryptMaxPasswordBytes) {
    return response.status(400).json({
      status: 'error',
      message: 'Password must be at least 8 characters and no more than 72 bytes.'
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail }).select('_id');

  if (existingUser) {
    return response.status(409).json({ status: 'error', message: 'Email is already registered.' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash
  });

  return response.status(201).json({
    message: 'Registration successful.',
    user: toSafeUser(user)
  });
};

export const login = async (request, response) => {
  const { email, password } = request.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string' || !password) {
    return response.status(400).json({
      status: 'error',
      message: 'A valid email and password are required.'
    });
  }

  if (Buffer.byteLength(password, 'utf8') > bcryptMaxPasswordBytes) {
    return response.status(400).json({
      status: 'error',
      message: 'Password must be no more than 72 bytes.'
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!emailPattern.test(normalizedEmail)) {
    return response.status(400).json({ status: 'error', message: 'A valid email is required.' });
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;

  if (!passwordMatches) {
    return response.status(401).json({ status: 'error', message: 'Invalid email or password.' });
  }

  const { secret, expiresIn } = getJwtConfig();
  const token = jwt.sign({ sub: user._id.toString() }, secret, {
    algorithm: 'HS256',
    expiresIn
  });

  return response.status(200).json({
    token,
    user: toSafeUser(user)
  });
};

export const getCurrentUser = async (request, response) => {
  const user = await User.findById(request.user.id).select('name email createdAt updatedAt');

  if (!user) {
    return response.status(401).json({ status: 'error', message: 'Authenticated user no longer exists.' });
  }

  return response.status(200).json({ user: toSafeUser(user) });
};
