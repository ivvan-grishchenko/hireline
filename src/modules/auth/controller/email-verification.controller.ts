import type { User } from '@hireline/contracts/user';

import { ApiAuth, ApiErrorResponses, ApiResponses, ApiUnexpectedError } from '@decorator/swagger';
// oxlint-disable-next-line typescript/consistent-type-imports
import { CurrentUser, EmailVerificationService, Public } from '@nestjs/authentication';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiAcceptedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import type { VerificationTokenDto } from '../dto';

import { emailVerificationResultSchema, verificationTokenSchema } from '../dto';

@ApiTags('Auth')
@ApiUnexpectedError()
@Controller('auth/email')
export class EmailVerificationController {
  constructor(private readonly emailVerificationService: EmailVerificationService) {}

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

  // "Send the link again", to the signed-in customer's current address.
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
  })
  async resend(@CurrentUser() user: User) {
    if (user.emailVerified) throw new ConflictException('Email address already verified');

    await this.emailVerificationService.send(user);
  }
}
