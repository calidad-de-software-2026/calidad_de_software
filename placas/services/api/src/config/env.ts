import 'dotenv/config';
import * as Joi from 'joi';

/** Variables de entorno validadas al arrancar. Si falta algo, la app no arranca y dice qué. */
const schema = Joi.object({
  PORT: Joi.number().default(3000),
  CORS_ORIGINS: Joi.string().default('http://localhost:5173'),

  DB_HOST: Joi.string().default('localhost'),
  DB_PORT: Joi.number().default(5432),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_NAME: Joi.string().required(),
  DB_SYNC: Joi.boolean().default(false),

  JWT_SECRET: Joi.string().min(16).required(),
  JWT_EXPIRES_IN: Joi.string().default('24h'),

  UPLOAD_DIR: Joi.string().default('uploads'),

  // Formatos de placa aceptados: L = letra, N = número. Colombia: carro ABC123, moto ABC12D
  PLATE_FORMATS: Joi.string().pattern(/^[LN]{4,10}(,[LN]{4,10})*$/).default('LLLNNN,LLLNNL'),
  // Confianza mínima (0-100) de Tesseract para aceptar una lectura
  OCR_MIN_CONFIDENCE: Joi.number().min(0).max(100).default(60),
}).unknown(true);

const { error, value } = schema.validate(process.env, { abortEarly: false });

if (error) {
  const missing = error.details.map((d) => `  - ${d.message}`).join('\n');
  throw new Error(
    `\nConfiguración inválida en services/api/.env:\n${missing}\n` +
      `Copia .env.example a .env y completa los valores.\n`,
  );
}

export const env = {
  port: value.PORT as number,
  corsOrigins: (value.CORS_ORIGINS as string).split(',').map((o) => o.trim()),
  db: {
    host: value.DB_HOST as string,
    port: value.DB_PORT as number,
    user: value.DB_USER as string,
    password: value.DB_PASSWORD as string,
    name: value.DB_NAME as string,
    sync: value.DB_SYNC as boolean,
  },
  jwt: {
    secret: value.JWT_SECRET as string,
    expiresIn: value.JWT_EXPIRES_IN as string,
  },
  uploadDir: value.UPLOAD_DIR as string,
  ocr: {
    plateFormats: (value.PLATE_FORMATS as string).split(','),
    minConfidence: value.OCR_MIN_CONFIDENCE as number,
  },
};
