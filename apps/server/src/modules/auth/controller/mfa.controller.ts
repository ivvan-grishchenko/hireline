import type { User } from '@hireline/contracts/user';
import type { SessionRecord } from '@nestjs/authentication';

import { ApiAuth, ApiErrorResponses, ApiResponses, ApiUnexpectedError } from '@decorator/swagger';
// oxlint-disable-next-line typescript/consistent-type-imports
import {
  Authenticate,
  CurrentSession,
  CurrentUser,
  MfaService,
  Public,
  SessionService,
  SignInService,
  TokenService,
} from '@nestjs/authentication';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiBody, ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

import {
  mfaConfirmationResultSchema,
  mfaEnrollmentResultSchema,
  mfaVerificationResultSchema,
} from '../dto';

@ApiTags('Auth')
@ApiUnexpectedError()
@Controller('auth/mfa')
export class MfaController {
  constructor(
    private readonly mfaService: MfaService,
    private readonly signInService: SignInService,
    private readonly sessionService: SessionService,
    private readonly tokenService: TokenService,
  ) {}

  // Returns the otpauth:// URI for the web app to show as a QR code,
  // and the secret for people who type it in instead.
  @Post('enroll')
  @ApiResponses(mfaEnrollmentResultSchema, {
    [HttpStatus.CREATED]: 'Authenticator enrollment started',
  })
  @ApiAuth()
  @ApiOperation({
    description:
      'Starts an authenticator enrollment for the signed-in user and returns the `otpauth://` URI for the QR code, plus the secret for manual entry. The authenticator is inactive until a code is confirmed.',
    operationId: 'enrollMfa',
    summary: 'Start authenticator enrollment',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'No valid session',
    [HttpStatus.CONFLICT]: 'An authenticator is already enrolled; use replace',
  })
  enroll(@CurrentUser() user: User) {
    return this.mfaService.enroll(user.id, user.email);
  }

  // A new phone. The current authenticator keeps working until /confirm
  // receives a code from the new one.
  @Authenticate({ mfa: true })
  @Post('replace')
  @ApiResponses(mfaEnrollmentResultSchema, {
    [HttpStatus.CREATED]: 'Replacement authenticator staged',
  })
  @ApiAuth()
  @ApiOperation({
    description:
      'Stages a new authenticator while the current one keeps working. The replacement takes effect once a code from the new authenticator is confirmed. Requires a session that already passed the second factor.',
    operationId: 'replaceMfa',
    summary: 'Replace the authenticator',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'No valid session, or the session has not passed the second factor',
  })
  replace(@CurrentUser() user: User) {
    return this.mfaService.enroll(user.id, user.email, { replace: true });
  }

  // The first code proves the authenticator works, and that this browser has
  // it: the session passes the second factor from here on, under a new cookie.
  // Recovery codes are shown once.
  // oxlint-disable-next-line ts-js/member-ordering
  @Post('confirm')
  @HttpCode(HttpStatus.OK)
  @ApiResponses(mfaConfirmationResultSchema, {
    [HttpStatus.OK]: 'Authenticator confirmed and recovery codes generated',
  })
  @ApiAuth()
  @ApiOperation({
    description:
      'Confirms the pending or staged authenticator with its first code. The current session passes the second factor from here on, under a new cookie, and one-time recovery codes are returned.',
    operationId: 'confirmMfa',
    summary: 'Confirm an authenticator',
  })
  @ApiBody({
    schema: {
      properties: {
        code: {
          description: 'Six-digit code from the authenticator app',
          example: '123456',
          type: 'string',
        },
      },
      required: ['code'],
      type: 'object',
    },
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'No valid session, or the code is invalid',
  })
  async confirm(@CurrentUser('id') userId: string, @Body('code') code: string) {
    const isMfaConfirmed = await this.signInService.confirmMfa(userId, code);

    if (!isMfaConfirmed) throw new UnauthorizedException('Invalid code');

    const recoveryCodes = await this.mfaService.generateRecoveryCodes(userId);

    return { recoveryCodes };
  }

  // Second step of signing in. A pending session counts as signed in
  // nowhere, so the route is public: completeMfa() reads the session cookie.
  @Public()
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @ApiResponses(mfaVerificationResultSchema, {
    [HttpStatus.OK]: 'The session passed the second factor',
  })
  @ApiOperation({
    description:
      'Second step of signing in: completes a pending session with a TOTP code or a recovery code. Reads the pending session cookie, which is why the route is public: such a session counts as signed in nowhere.',
    operationId: 'verifyMfa',
    summary: 'Complete the second factor',
  })
  @ApiBody({
    schema: {
      properties: {
        code: {
          description: 'Six-digit code from the authenticator app',
          example: '123456',
          type: 'string',
        },
        recoveryCode: {
          description: 'Single-use recovery code, when the authenticator is unavailable',
          example: 'ABCDE-FGHJK',
          type: 'string',
        },
      },
      type: 'object',
    },
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'No pending session, or the code is invalid',
  })
  async verify(
    @Body('code') code: string | undefined,
    @Body('recoveryCode') recoveryCode: string | undefined,
  ) {
    const issued = await this.signInService.completeMfa({ code, recoveryCode });

    if (!issued) throw new UnauthorizedException('Invalid code');

    return { mfa: issued.session.mfa };
  }

  // Takes a verified session and a fresh code: a session left signed in on a
  // shared computer isn't enough.
  // oxlint-disable-next-line ts-js/member-ordering
  @Authenticate({ mfa: true })
  @Post('disable')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiAuth()
  @ApiOperation({
    description:
      'Removes the authenticator and its recovery codes. Requires a session that already passed the second factor and a fresh code; the other sessions and refresh tokens of the user are revoked.',
    operationId: 'disableMfa',
    summary: 'Disable the authenticator',
  })
  @ApiBody({
    schema: {
      properties: {
        code: {
          description: 'Six-digit code from the authenticator app',
          example: '123456',
          type: 'string',
        },
      },
      required: ['code'],
      type: 'object',
    },
  })
  @ApiNoContentResponse({
    description: 'Authenticator removed and other sessions revoked',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'No verified session, or the code is invalid',
  })
  async disable(
    @CurrentUser('id') userId: string,
    @CurrentSession() current: SessionRecord,
    @Body('code') code: string,
  ) {
    const isTotpVerified = await this.mfaService.verifyTotp(userId, code);

    if (!isTotpVerified) throw new UnauthorizedException('Invalid code');

    await this.mfaService.disable(userId);
    // The other sessions and refresh tokens passed the second factor, and still would.
    await this.sessionService.revokeAll(userId, { except: current.id });
    await this.tokenService.revokeAll(userId);
  }
}
