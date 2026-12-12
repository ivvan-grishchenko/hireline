import { ApiAuth, ApiErrorResponses, ApiResponses, ApiUnexpectedError } from '@decorator/swagger';
// oxlint-disable-next-line typescript/consistent-type-imports
import { PasswordResetService } from '@nestjs/authentication';
import { BadRequestException, Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiAcceptedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, minutes } from '@nestjs/throttler';
import { IpUtil } from '@util/ip.util';

import type { EmailDto, ResetPasswordDto } from '../dto';

import { emailSchema, passwordResetResultSchema, resetPasswordSchema } from '../dto';

@ApiTags('Auth')
@ApiUnexpectedError()
@ApiAuth()
@Controller('auth/password')
export class PasswordResetController {
  constructor(private readonly passwordResetService: PasswordResetService) {}

  // The same answer, as fast, whether or not the address has an account:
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
      'Starts a password reset if the address belongs to an account. Every address gets the same `202` answer, whether or not it is registered, so the endpoint cannot be used to enumerate accounts. The link goes to the address stored on the account, never to the one typed in the form.',
    operationId: 'requestPasswordReset',
    summary: 'Request a password reset link',
  })
  @ApiAcceptedResponse({
    description: 'Reset email queued if the address belongs to an account',
  })
  @ApiErrorResponses({
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'The request body failed validation',
  })
  forgot(@Body({ schema: emailSchema }) body: EmailDto) {
    this.passwordResetService.request(body.email);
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
