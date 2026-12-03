import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { extname, resolve } from 'node:path';
import { diskStorage } from 'multer';
import { env } from '../../config/env';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB

/** Interceptor para subir UNA imagen en el campo "file" a UPLOAD_DIR */
export const ImageUpload = () =>
  FileInterceptor('file', {
    limits: { fileSize: MAX_IMAGE_BYTES },
    fileFilter: (_req, file, cb) =>
      file.mimetype.startsWith('image/')
        ? cb(null, true)
        : cb(new BadRequestException('Solo se permiten imágenes'), false),
    storage: diskStorage({
      destination: resolve(env.uploadDir),
      filename: (_req, file, cb) =>
        cb(null, `${randomUUID()}${extname(file.originalname || '.jpg').toLowerCase() || '.jpg'}`),
    }),
  });

/** URL pública de un archivo subido, según el host con el que llegó la petición */
export const publicUrl = (req: { protocol: string; get(name: string): string | undefined }, filename: string) =>
  `${req.protocol}://${req.get('host')}/uploads/${filename}`;
