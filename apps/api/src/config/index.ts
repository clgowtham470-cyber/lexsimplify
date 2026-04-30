import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    name: process.env.DB_NAME || 'lexsimplify',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'default_secret',
    expiresIn: '7d',
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
  },
  gemini: {
    apiKey: process.env.GOOGLE_API_KEY || '',
  },
  groq: {
    apiKey: process.env.GROQ_API_KEY || '',
  },
  upload: {
    dir: process.env.UPLOAD_DIR || './uploads',
    maxFileMB: parseInt(process.env.MAX_FILE_MB || '20', 10),
  },
};
