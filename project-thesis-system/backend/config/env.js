require('dotenv').config();

const isProd = () => process.env.NODE_ENV === 'production';
const list = (v) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean);

const config = {
  get isProd() { return isProd(); },
  get port() { return parseInt(process.env.PORT, 10) || 5000; },
  get mongoUri() { return process.env.MONGO_URI; },
  get accessSecret() { return process.env.JWT_ACCESS_SECRET; },
  get refreshSecret() { return process.env.JWT_REFRESH_SECRET; },
  get accessTtl() { return process.env.ACCESS_TOKEN_TTL || '15m'; },
  get refreshDays() { return parseInt(process.env.REFRESH_TOKEN_DAYS, 10) || 7; },
  get bcryptRounds() { return parseInt(process.env.BCRYPT_ROUNDS, 10) || 12; },
  get clientOrigins() { return list(process.env.CLIENT_URL || 'http://localhost:5173'); },
  get cookieSameSite() { return process.env.COOKIE_SAMESITE || 'lax'; },
  get trustProxy() { return process.env.TRUST_PROXY === 'true'; },
  get uploadDir() { return require('path').resolve(process.env.UPLOAD_DIR || 'uploads'); },
  get maxUploadMb() { return parseInt(process.env.MAX_UPLOAD_MB, 10) || 50; },

  /** Fail fast when required settings are missing, or secrets are placeholders in production. */
  assertEnv() {
    const missing = ['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'].filter((k) => !process.env[k]);
    if (missing.length) throw new Error(`Missing environment variables: ${missing.join(', ')}`);
    if (isProd()) {
      const weak = [process.env.JWT_ACCESS_SECRET, process.env.JWT_REFRESH_SECRET].some(
        (s) => s.startsWith('change-me') || s.length < 32
      );
      if (weak) throw new Error('JWT secrets must be random strings of 32+ characters in production');
    }
  },
};
module.exports = config;
