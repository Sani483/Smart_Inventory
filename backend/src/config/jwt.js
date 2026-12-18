const getJwtConfig = () => {
  const { JWT_SECRET: secret, JWT_EXPIRES_IN: expiresIn } = process.env;

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 bytes.');
  }

  if (!expiresIn) {
    throw new Error('JWT_EXPIRES_IN must be configured.');
  }

  return { secret, expiresIn };
};

export default getJwtConfig;
