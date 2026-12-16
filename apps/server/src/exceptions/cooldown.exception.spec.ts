import { HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import { CooldownException } from './cooldown.exception';

describe('CooldownException', () => {
  it('should carry the retry-after hint and a default message', () => {
    const exception = new CooldownException(30);

    expect(exception).toBeInstanceOf(HttpException);
    expect(exception.retryAfter).toBe(30);
    expect(exception.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(exception.message).toBe('Please wait before trying again');
    expect(exception.getResponse()).toEqual({
      message: 'Please wait before trying again',
      retryAfter: 30,
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
    });
  });

  it('should use a custom message when one is provided', () => {
    const exception = new CooldownException(5, 'Slow down');

    expect(exception.retryAfter).toBe(5);
    expect(exception.getResponse()).toEqual({
      message: 'Slow down',
      retryAfter: 5,
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
    });
  });
});
