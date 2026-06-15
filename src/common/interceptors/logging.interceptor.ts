import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request, Response } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    
    const { method, url } = request;
    const userAgent = request.get('user-agent') || '';
    const now = Date.now();

    return next
      .handle()
      .pipe(
        tap(() => {
          const { statusCode } = response;
          const contentLength = response.get('content-length');
          this.logger.log(
            `${method} ${url} ${statusCode} ${contentLength} - ${userAgent} ${
              Date.now() - now
            }ms`,
          );
        }),
      );
  }
}
