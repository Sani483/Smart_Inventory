import jwt from 'jsonwebtoken';
import getJwtConfig from '../config/jwt.js';

const authenticateToken = (request, response, next) => {
  const authorization = request.headers.authorization;
  const [scheme, token] = authorization?.split(' ') ?? [];

  if (scheme !== 'Bearer' || !token) {
    return response.status(401).json({ status: 'error', message: 'A bearer token is required.' });
  }

  const { secret } = getJwtConfig();

  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });

    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      return response.status(401).json({ status: 'error', message: 'Invalid or expired token.' });
    }

    request.user = { id: payload.sub };
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return response.status(401).json({ status: 'error', message: 'Invalid or expired token.' });
    }

    return next(error);
  }
};

export default authenticateToken;
