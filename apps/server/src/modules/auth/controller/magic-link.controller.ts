import { ApiErrorResponses, ApiResponses, ApiUnexpectedError } from '@decorator/swagger';
// oxlint-disable-next-line typescript/consistent-type-imports
import { MagicLinkService, Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiAcceptedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle, minutes } from '@nestjs/throttler';

import type { MagicLinkRequestDto, MagicLinkTokenDto } from '../dto';

import { magicLinkRequestSchema, magicLinkResultSchema, magicLinkTokenSchema } from '../dto';

@Public()
@Controller('auth/magic-link')
@ApiTags('Auth')
@ApiUnexpectedError()
export class MagicLinkController {
  constructor(private readonly magicLinkService: MagicLinkService) {}

  @Throttle({
    account: { limit: 3, ttl: minutes(15) },
    default: { limit: 10, ttl: minutes(15) },
  })
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    description:
      'Sends a passwordless sign-in link and sets an `HttpOnly` transaction cookie that binds it to this browser. Answers `202` whether or not the address has an account, so the response reveals nothing. `redirectTo` is stored with the link; only a relative path is kept.',
    operationId: 'requestMagicLink',
    summary: 'Send a magic sign-in link',
  })
  @ApiAcceptedResponse({
    description: 'The request was accepted; a link is sent when the address has an account',
  })
  @ApiErrorResponses({
    [HttpStatus.FORBIDDEN]: 'The request came from another origin',
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'The request body failed validation',
  })
  async request(@Body({ schema: magicLinkRequestSchema }) body: MagicLinkRequestDto) {
    await this.magicLinkService.create(body.email, { redirectTo: body.redirectTo });
  }

  // Called by the page the link opens, which POSTs the token from its URL.
  // oxlint-disable-next-line ts-js/member-ordering
  @Throttle({
    account: { limit: 3, ttl: minutes(15) },
    default: { limit: 10, ttl: minutes(15) },
  })
  @Post('consume')
  @HttpCode(HttpStatus.OK)
  @ApiResponses(magicLinkResultSchema, {
    [HttpStatus.OK]: 'The link was used and the session was started',
  })
  @ApiOperation({
    description:
      'Burns the single-use token from the link and signs the browser in, setting the session cookie. The link must be opened in the browser that requested it. Unknown, used and expired tokens share one answer, and a link presented in another browser is refused with `401 not_this_browser`.',
    operationId: 'consumeMagicLink',
    summary: 'Use a magic sign-in link',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]:
      'The link is invalid or expired, or it was opened in another browser',
    [HttpStatus.FORBIDDEN]: 'The request came from another origin',
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'The request body failed validation',
  })
  async consume(@Body({ schema: magicLinkTokenSchema }) body: MagicLinkTokenDto) {
    // A link opened in another browser throws MagicLinkError, which the module
    // answers: a 401 telling the customer to open it where they asked for it.
    const result = await this.magicLinkService.consume(body.token);

    if (!result) throw new UnauthorizedException('Invalid or expired link');

    return { mfaRequired: result.session.mfa === 'pending', redirectTo: result.redirectTo ?? '/' };
  }
}
