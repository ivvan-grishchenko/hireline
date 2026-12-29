import type { EmailDto, ResetPasswordDto } from '@hireline/contracts/auth';

import { ApiErrorResponses, ApiResponses, ApiUnexpectedError } from '@decorator/swagger';
import {
  emailSchema,
  forgotPasswordCooldownSchema,
  passwordResetResultSchema,
  resetPasswordSchema,
} from '@hireline/contracts/auth';
import { AUTH_INJECT } from '@module/auth/auth.enum';
// oxlint-disable-next-line typescript/consistent-type-imports
import { ResetPasswordCooldownService } from '@module/auth/service';
// oxlint-disable-next-line typescript/consistent-type-imports
import { PasswordResetService, Public } from '@nestjs/authentication';
import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import { ApiAcceptedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle, Throttle, minutes } from '@nestjs/throttler';
import { IpUtil } from '@util/ip.util';

@Public()
@ApiTags('Auth')
@ApiUnexpectedError()
@Controller('auth/password')
export class PasswordResetController {
  constructor(
    @Inject(AUTH_INJECT.PASSWORD_RESET_COOLDOWN_SERVICE)
    private readonly cooldownService: ResetPasswordCooldownService,

    private readonly passwordResetService: PasswordResetService,
  ) {}

  // The same answer, as fast, whether the address has an account:
  // request() returns before it looks the address up.
  @Throttle({
    // Per address, from any IP address.
    account: { getTracker: (req) => IpUtil.accountEmailTracker(req), limit: 3, ttl: minutes(15) },
    default: { limit: 10, ttl: minutes(15) },
  })
  @Post('forgot')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    description:
      'Starts a password reset if the address belongs to an account. Every address gets the same `202` answer, whether or not it is registered, so the endpoint cannot be used to enumerate accounts. The link goes to the address stored on the account, never to the one typed in the form. While the per-address cooldown is active every address likewise gets the same `429` answer with `retryAfter` (seconds).',
    operationId: 'requestPasswordReset',
    summary: 'Request a password reset link',
  })
  @ApiAcceptedResponse({
    description: 'Reset email queued if the address belongs to an account',
  })
  @ApiErrorResponses({
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'The request body failed validation',
    [HttpStatus.TOO_MANY_REQUESTS]: 'Password reset cooldown active; see retryAfter (seconds)',
  })
  async forgot(@Body({ schema: emailSchema }) body: EmailDto) {
    await this.cooldownService.run(body.email, () => this.passwordResetService.request(body.email));
  }

  // The client reads this on mount/refresh to restore the countdown.
  // Skip the global per-account throttler: this read names an email in the
  // body, so it would otherwise also draw from the 5/15min account bucket
  // and 429 legitimate countdown reads long before the 30/min below.
  @SkipThrottle({ account: true })
  @Throttle({ default: { limit: 30, ttl: minutes(1) } })
  @Post('forgot/cooldown')
  @HttpCode(HttpStatus.OK)
  @ApiResponses(forgotPasswordCooldownSchema, {
    [HttpStatus.OK]: 'Amount of seconds left before retry',
  })
  @ApiErrorResponses({
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'The request body failed validation',
    [HttpStatus.TOO_MANY_REQUESTS]: 'Too many cooldown checks; retry after a moment',
  })
  @ApiOperation({
    operationId: 'getForgotPasswordCooldown',
    summary: 'Seconds until the forgot password email can be resent',
  })
  async getCooldown(@Body({ schema: emailSchema }) body: EmailDto) {
    const remaining = await this.cooldownService.remaining(body.email);

    return { retryAfter: remaining };
  }

  // Called by the page the link opens, with the token from its URL and the new password.
  @Post('reset')
  @HttpCode(HttpStatus.OK)
  @ApiResponses(passwordResetResultSchema, {
    [HttpStatus.OK]: 'Password changed and the session was started',
  })
  @ApiOperation({
    description:
      'Burns the single-use token from the reset email, stores the new password and signs the user in. Every existing session of the account is ended. Links are posted back rather than followed, so mail scanners cannot use them up.',
    operationId: 'resetPassword',
    summary: 'Set a new password',
  })
  @ApiErrorResponses({
    [HttpStatus.BAD_REQUEST]: 'The token is invalid, already used or expired',
    [HttpStatus.FORBIDDEN]: 'Reset refused for a cross-origin request',
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'The request body failed validation',
  })
  async reset(@Body({ schema: resetPasswordSchema }) body: ResetPasswordDto) {
    const result = await this.passwordResetService.reset(body.token, body.password, {
      signIn: true,
    });
    if (!result) throw new BadRequestException('Invalid or expired link');

    return { mfaRequired: result.signedIn?.session.mfa === 'pending' };
  }
}
