import { ApiErrorResponses, ApiResponses, ApiUnexpectedError } from '@decorator/swagger';
// oxlint-disable-next-line typescript/consistent-type-imports
import { Public, TokenService } from '@nestjs/authentication';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, minutes } from '@nestjs/throttler';

import type { RefreshTokenDto, TokenRequestDto } from '../dto';
import type { ICredentialsService } from '../interface';

import { AUTH_INJECT } from '../auth.enum';
import { refreshTokenSchema, tokenPairSchema, tokenRequestSchema } from '../dto';

@Public()
@Controller('auth/token')
@ApiTags('Auth')
@ApiUnexpectedError()
export class TokenController {
  constructor(
    @Inject(AUTH_INJECT.CREDENTIALS_SERVICE)
    private readonly credentialsService: ICredentialsService,
    private readonly tokenService: TokenService,
  ) {}

  @Throttle({
    account: { limit: 5, ttl: minutes(15) },
    default: { limit: 30, ttl: minutes(15) },
  })
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiResponses(tokenPairSchema, { [HttpStatus.OK]: 'Tokens issued' })
  @ApiOperation({
    description:
      'Issues a short-lived JWT access token and a single-use refresh token for clients that do not keep cookies. Accounts with MFA enrolled must send `code` (or a `recoveryCode`) as the second factor; without one the request is refused with `401 mfa_required`.',
    operationId: 'issueToken',
    summary: 'Issue an access and refresh token',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'A second factor is required, or the submitted code is invalid',
    [HttpStatus.UNPROCESSABLE_ENTITY]:
      'Invalid email or password, or the request body failed validation',
  })
  async issue(@Body({ schema: tokenRequestSchema }) body: TokenRequestDto) {
    const user = await this.credentialsService.verify(body.email, body.password);

    if (!user) throw new UnprocessableEntityException('Invalid email or password');

    return this.tokenService.issue(user.id, {
      // `amr` goes into this access token and into every refreshed one.
      claims: { amr: ['pwd'] },
      method: 'password',
      // Checked only for customers with an authenticator.
      secondFactor: { code: body.code, recoveryCode: body.recoveryCode },
    });
  }

  // An unknown, expired or reused refresh token gets a 401.
  @Throttle({
    account: { limit: 5, ttl: minutes(15) },
    default: { limit: 30, ttl: minutes(15) },
  })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiResponses(tokenPairSchema, { [HttpStatus.OK]: 'A new token pair' })
  @ApiOperation({
    description:
      'Spends a single-use refresh token and returns its successor together with a new access token. Presenting a token that was already used revokes the whole family, and the client has to sign in again.',
    operationId: 'refreshToken',
    summary: 'Refresh an access token',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'The refresh token is unknown, expired or was already used',
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'The request body failed validation',
  })
  refresh(@Body({ schema: refreshTokenSchema }) body: RefreshTokenDto) {
    return this.tokenService.refresh(body.refreshToken);
  }

  // Signs the mobile app out on this device. Unknown tokens get the same
  // answer, as in RFC 7009.
  @Throttle({
    account: { limit: 5, ttl: minutes(15) },
    default: { limit: 30, ttl: minutes(15) },
  })
  @Post('revoke')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    description:
      'Revokes a refresh token so it cannot be spent. Unknown tokens get the same `204` answer, as in RFC 7009.',
    operationId: 'revokeToken',
    summary: 'Revoke a refresh token',
  })
  @ApiNoContentResponse({
    description: 'Refresh token revoked, or it was unknown',
  })
  @ApiErrorResponses({
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'The request body failed validation',
  })
  async revoke(@Body({ schema: refreshTokenSchema }) body: RefreshTokenDto) {
    await this.tokenService.revoke(body.refreshToken);
  }
}
