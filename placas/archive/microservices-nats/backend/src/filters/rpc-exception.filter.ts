import { Catch, HttpException, RpcExceptionFilter } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { Observable, throwError } from 'rxjs';

/**
 * Convierte cualquier excepción del microservicio en un payload
 * { status, message } que viaja por NATS hasta el gateway.
 * Sin esto, Nest serializa las HttpException como "Internal server error"
 * y el gateway responde 500 incluso ante credenciales inválidas (401).
 */
@Catch()
export class AllRpcExceptionsFilter implements RpcExceptionFilter<unknown> {
  catch(exception: unknown): Observable<never> {
    if (exception instanceof HttpException) {
      const res = exception.getResponse();
      const message =
        typeof res === 'string' ? res : ((res as { message?: unknown }).message ?? exception.message);
      return throwError(() => ({ status: exception.getStatus(), message }));
    }
    if (exception instanceof RpcException) {
      const err = exception.getError();
      return throwError(() =>
        typeof err === 'object' && err !== null ? err : { status: 400, message: err },
      );
    }
    const message = exception instanceof Error ? exception.message : 'Internal server error';
    console.error('[RPC] Error no controlado:', exception);
    return throwError(() => ({ status: 500, message }));
  }
}
