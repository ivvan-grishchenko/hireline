import { ApiErrorResponses, ApiUnexpectedError } from '@decorator/swagger';
// oxlint-disable-next-line typescript/consistent-type-imports
import { OidcService, Public } from '@nestjs/authentication';
import { Controller, Get, HttpStatus, Param, Query, Redirect } from '@nestjs/common';
import { ApiFoundResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

@Public()
@ApiTags('Auth')
@ApiUnexpectedError()
@Controller('auth/oidc')
export class OidcController {
  constructor(private readonly oidcService: OidcService) {}

  // "Sign in with Google" links here. With ?link=true, "Connect Google"
  // links the Google account to the signed-in customer instead.
  @Get(':provider/login')
  @Redirect()
  @ApiOperation({
    description:
      "Starts an OpenID Connect sign-in: stores the login transaction, sets an `HttpOnly` transaction cookie bound to this browser, and answers a `302` to the provider's authorization page. With `link=true`, the provider account is attached to the signed-in user instead of signing in.",
    operationId: 'oidcLogin',
    summary: 'Start an OpenID Connect sign-in',
  })
  @ApiParam({
    description: 'Name of a configured provider, such as `google`',
    example: 'google',
    name: 'provider',
  })
  @ApiQuery({
    description:
      'Relative path to land on after signing in; anything else is ignored and the configured default is used',
    example: '/dashboard',
    name: 'redirectTo',
    required: false,
    type: String,
  })
  @ApiQuery({
    description:
      'Set to `true` to link the provider account to the signed-in user instead of signing in',
    example: 'true',
    name: 'link',
    required: false,
    type: String,
  })
  @ApiFoundResponse({
    description:
      'Redirect toward the provider authorization endpoint; the transaction cookie is set',
    headers: {
      Location: {
        description: 'Provider authorization URL',
        schema: { type: 'string' },
      },
    },
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'A `link=true` flow was started without a signed-in session',
    [HttpStatus.FORBIDDEN]: 'A cross-site `link=true` request was refused',
    [HttpStatus.NOT_FOUND]: 'The provider is not configured',
    [HttpStatus.BAD_GATEWAY]: 'The provider is unreachable or misconfigured',
  })
  login(
    @Param('provider') provider: string,
    @Query('redirectTo') redirectTo?: string,
    @Query('link') link?: string,
  ) {
    return this.oidcService.start(provider, { link: link === 'true', redirectTo });
  }

  // Where Google sends the browser back.
  // oxlint-disable-next-line ts-js/member-ordering
  @Get(':provider/callback')
  @Redirect()
  @ApiOperation({
    description:
      "Completes an OpenID Connect sign-in: checks the `state` against the browser's transaction cookie, exchanges the authorization code, and answers a `302` to the login's `redirectTo`, or the configured default. A sign-in sets the session cookie, a link flow keeps the current session, and the transaction cookie is cleared.",
    operationId: 'oidcCallback',
    summary: 'Complete an OpenID Connect sign-in',
  })
  @ApiParam({
    description: 'Name of the provider that sent the browser back',
    example: 'google',
    name: 'provider',
  })
  @ApiQuery({
    description: 'State of the login transaction, checked against the transaction cookie',
    example: '0f9c2a7d4e8b1a6c3d5e7f9a0b2c4d6e',
    name: 'state',
    required: true,
    type: String,
  })
  @ApiQuery({
    description: 'Authorization code issued by the provider',
    example: '4/0AX4XfWh',
    name: 'code',
    required: false,
    type: String,
  })
  @ApiQuery({
    description: 'Error code the provider answered with instead of a code',
    example: 'access_denied',
    name: 'error',
    required: false,
    type: String,
  })
  @ApiFoundResponse({
    description: 'Redirect back into the app; the session and transaction cookies are set',
    headers: {
      Location: {
        description: 'Path to land on after the sign-in',
        schema: { type: 'string' },
      },
    },
  })
  @ApiErrorResponses({
    [HttpStatus.BAD_REQUEST]:
      'The `state` does not match the transaction cookie, or the login is unknown or expired',
    [HttpStatus.UNAUTHORIZED]:
      "A link flow finished after its session was signed out, or the provider's answer failed verification",
    [HttpStatus.FORBIDDEN]:
      'The provider account is not allowed, or could not be linked to this user',
    [HttpStatus.NOT_FOUND]: 'The provider is not configured',
    [HttpStatus.BAD_GATEWAY]: 'The provider is unreachable or misconfigured',
  })
  callback(@Param('provider') provider: string, @Query() query: Record<string, string>) {
    return this.oidcService.finish(provider, query);
  }
}
