import { HttpException, HttpStatus } from '@nestjs/common';

export class CooldownException extends HttpException {
  constructor(
    public readonly retryAfter: number,
    message = 'Please wait before trying again',
  ) {
    super(
      { message, retryAfter, statusCode: HttpStatus.TOO_MANY_REQUESTS },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
