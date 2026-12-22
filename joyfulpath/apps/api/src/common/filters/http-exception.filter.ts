import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Common database errors get a proper status instead of a 500.
    const prismaCode = (exception as any)?.code;
    const prismaStatus: Record<string, [number, string]> = {
      P2002: [HttpStatus.CONFLICT, 'This record already exists'],
      P2025: [HttpStatus.NOT_FOUND, 'Record not found'],
      P2003: [HttpStatus.BAD_REQUEST, 'A related record does not exist'],
    };
    const mapped =
      !(exception instanceof HttpException) && typeof prismaCode === 'string'
        ? prismaStatus[prismaCode]
        : undefined;

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : mapped
          ? mapped[0]
          : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : mapped
          ? mapped[1]
          : 'Internal server error';

    if (status >= 500) {
      // Unexpected errors were returned as "Internal server error" with no trace anywhere.
      this.logger.error(
        `${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message:
        typeof message === 'string'
          ? message
          : (message as any).message || message,
    });
  }
}
