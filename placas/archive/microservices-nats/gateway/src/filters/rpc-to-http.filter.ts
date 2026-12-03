import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import type { Response } from 'express';

/**
 * Traduce los errores que llegan por NATS ({ status, message }) a respuestas
 * HTTP con el código correcto, y devuelve 503 cuando NATS o el microservicio
 * destino no están disponibles (en lugar de un 500 genérico).
 */
@Catch()
export class RpcToHttpExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      return res
        .status(exception.getStatus())
        .json(typeof body === 'string' ? { statusCode: exception.getStatus(), message: body } : body);
    }

    const message: string = exception?.message ?? 'Internal server error';
    if (
      exception?.code === 'CONNECTION_REFUSED' ||
      (typeof message === 'string' &&
        (message.includes('Empty response') || message.includes('no subscribers')))
    ) {
      return res.status(503).json({
        statusCode: 503,
        message:
          'Microservicio no disponible. Revisa que NATS y el servicio auth/backend estén corriendo.',
      });
    }

    const status = Number(exception?.status);
    const code = Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
    if (code === 500) console.error('[Gateway] Error no controlado:', exception);
    return res.status(code).json({ statusCode: code, message });
  }
}
