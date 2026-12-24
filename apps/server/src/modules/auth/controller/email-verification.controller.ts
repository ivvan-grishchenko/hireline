import type { VerificationTokenDto } from '@hireline/contracts/auth';
import type { User } from '@hireline/contracts/user';

import { ApiAuth, ApiErrorResponses, ApiResponses, ApiUnexpectedError } from '@decorator/swagger';
import {
  emailVerificationCooldownSchema,
  emailVerificationResultSchema,
  verificationTokenSchema,
} from '@hireline/contracts/auth';
// oxlint-disable-next-line typescript/consistent-type-imports
import { CurrentUser, EmailVerificationService, Public } from '@nestjs/authentication';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import { ApiAcceptedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, minutes } from '@nestjs/throttler';

import { AUTH_INJECT } from '../auth.enum';
// oxlint-disable-next-line typescript/consistent-type-imports
import { EmailVerificationCooldownService } from '../service';

@ApiTags('Auth')
@ApiUnexpectedError()
@Controller('auth/email')
export class EmailVerificationController {
  constructor(
    @Inject(AUTH_INJECT.EMAIL_VERIFICATION_COOLDOWN_SERVICE)
    private readonly cooldownService: EmailVerificationCooldownService,

    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  @Public()
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @ApiResponses(emailVerificationResultSchema, { [HttpStatus.OK]: 'The address was verified' })
  @ApiOperation({
    description:
      'Burns the single-use token from the verification email and marks the address as verified. Links are posted back rather than followed, so mail scanners cannot use them up.',
    operationId: 'verifyEmail',
    summary: 'Verify an email address',
  })
  @ApiErrorResponses({
    [HttpStatus.BAD_REQUEST]: 'The token is invalid, already used or expired',
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'The request body failed validation',
  })
  async verify(@Body({ schema: verificationTokenSchema }) body: VerificationTokenDto) {
    const verified = await this.emailVerificationService.verify(body.token);

    if (!verified) throw new BadRequestException('Invalid or expired link');

    return { email: verified.email, emailVerified: true };
  }

  // The per-user backoff is the real limiter. This is only an IP-level backstop,
  // loosened so it doesn't trip before the backoff does.
  // oxlint-disable-next-line ts-js/member-ordering
  @Throttle({ default: { limit: 10, ttl: minutes(15) } })
  @Post('verification')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAuth()
  @ApiOperation({
    description:
      'Sends a new verification link to the current address of the signed-in customer. The session cookie identifies the user.',
    operationId: 'resendEmailVerification',
    summary: 'Resend the verification email',
  })
  @ApiAcceptedResponse({
    description: 'Verification email queued',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'No valid session',
    [HttpStatus.CONFLICT]: 'The email address is already verified',
    [HttpStatus.TOO_MANY_REQUESTS]: 'Resend cooldown active; see retryAfter (seconds)',
  })
  async resend(@CurrentUser() user: User) {
    if (user.emailVerified) throw new ConflictException('Email address already verified');

    // Acquires the cooldown, sends, and gives the attempt back if the send throws.
    await this.cooldownService.run(user.id, () => this.emailVerificationService.send(user));
  }

  // The client reads this on mount/refresh to restore the countdown.
  // oxlint-disable-next-line ts-js/member-ordering
  @Throttle({ default: { limit: 30, ttl: minutes(1) } })
  @Get('verification/cooldown')
  @ApiResponses(emailVerificationCooldownSchema, {
    [HttpStatus.OK]: 'Amount of seconds left before retry',
  })
  @ApiAuth()
  @ApiOperation({
    operationId: 'getEmailVerificationCooldown',
    summary: 'Seconds until the verification email can be resent',
  })
  @ApiErrorResponses({ [HttpStatus.UNAUTHORIZED]: 'No valid session' })
  async getCooldown(@CurrentUser() user: User) {
    const remaining = await this.cooldownService.remaining(user.id);

    return { retryAfter: remaining };
  }
}
