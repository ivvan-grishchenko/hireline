import type { SignInDto, SignUpDto } from '@hireline/contracts/auth';
import type { User } from '@hireline/contracts/user';
import type { SessionRecord } from '@nestjs/authentication';

import { ApiAuth, ApiErrorResponses, ApiResponses, ApiUnexpectedError } from '@decorator/swagger';
import { signInResultSchema, signInSchema, signUpSchema } from '@hireline/contracts/auth';
import { userSchema } from '@hireline/contracts/user';
// oxlint-disable-next-line typescript/consistent-type-imports
import {
  CurrentSession,
  CurrentUser,
  EmailVerificationService,
  Public,
  SessionService,
  SignInService,
} from '@nestjs/authentication';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  NotFoundException,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiNoContentResponse, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { SkipThrottle, Throttle, hours, minutes } from '@nestjs/throttler';

import type { ICredentialsService } from '../interface';

import { AUTH_INJECT } from '../auth.enum';
import { sessionListSchema } from '../dto';

@Controller('auth')
@ApiTags('Auth')
@ApiUnexpectedError()
export class AuthController {
  constructor(
    @Inject(AUTH_INJECT.CREDENTIALS_SERVICE)
    private readonly credentialsService: ICredentialsService,
    private readonly signInService: SignInService,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly sessionService: SessionService,
  ) {}

  // The session started at sign-up is enough: a user whose email is not
  // verified yet still reads their own profile. A session still waiting for
  // its second factor is refused by the guard (401 mfa_required).
  @Get('me')
  @ApiResponses(userSchema, { [HttpStatus.OK]: 'The signed-in user profile' })
  @ApiAuth()
  @ApiOperation({
    description:
      'Returns the profile of the user identified by the session cookie, including email-verification status. Available to users who have not verified their email yet. The response never includes the password hash.',
    operationId: 'getCurrentUser',
    summary: 'Get the current user',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]:
      'No valid session, or a session still waiting for its second factor (mfa_required)',
  })
  me(@CurrentUser() user: User) {
    return user;
  }

  // oxlint-disable-next-line ts-js/member-ordering
  @Get('sessions')
  @ApiResponses(sessionListSchema, {
    [HttpStatus.OK]: 'Sessions still signed in for the current user',
  })
  @ApiAuth()
  @ApiOperation({
    description:
      'Lists the sessions still signed in for the current user, with the session that made the request marked as current.',
    operationId: 'listSessions',
    summary: 'List active sessions',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'No valid session',
  })
  async list(@CurrentUser('id') userId: string, @CurrentSession() current: SessionRecord) {
    const sessions = await this.sessionService.list(userId);

    return sessions.map(({ id, createdAt, lastActiveAt, metadata }) => ({
      createdAt,
      current: id === current.id,
      id,
      lastActiveAt,
      userAgent: metadata?.['user-agent'] ?? null,
    }));
  }

  // revoke() only ends a session of this user: another customer's id is a 404.
  @Delete('sessions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiAuth()
  @ApiOperation({
    description:
      "Ends one session of the current user. Another customer's session id is not found.",
    operationId: 'revokeSession',
    summary: 'End a session',
  })
  @ApiParam({
    description: 'Session id from the session list',
    example: '0f9c2a7d4e8b1a6c3d5e7f9a0b2c4d6e',
    name: 'id',
  })
  @ApiNoContentResponse({
    description: 'Session ended',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'No valid session',
    [HttpStatus.NOT_FOUND]: 'No such session for this user',
  })
  async revoke(@CurrentUser('id') userId: string, @Param('id') id: string) {
    const isRevoked = await this.sessionService.revoke(id, { userId });

    if (!isRevoked) throw new NotFoundException();
  }

  // Public, so that a session still waiting for its second factor can sign
  // out too. signOut() ends the session in this browser's cookie.
  @Public()
  @Post('sign-out')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    description:
      "Ends the session in this browser's cookie. Public so that a session still waiting for its second factor can sign out too.",
    operationId: 'signOut',
    summary: 'Sign out this browser',
  })
  @ApiNoContentResponse({
    description: 'Session ended',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'No session cookie to end',
  })
  async signOut() {
    const isSignedOut = await this.signInService.signOut();

    if (!isSignedOut) throw new UnauthorizedException(); // no session cookie, e.g. a bearer token
  }

  @Post('sign-out-everywhere')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiAuth()
  @ApiOperation({
    description: 'Ends every session of the current user, including the one that made the request.',
    operationId: 'signOutEverywhere',
    summary: 'Sign out everywhere',
  })
  @ApiNoContentResponse({
    description: 'All sessions ended',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'No valid session',
  })
  async signOutEverywhere(@CurrentUser('id') userId: string) {
    await this.signInService.signOutEverywhere(userId);
  }

  @Public()
  @SkipThrottle({ account: true })
  @Throttle({ default: { limit: 10, ttl: hours(1) } })
  @Post('sign-up')
  @ApiResponses(userSchema, { [HttpStatus.CREATED]: 'Account created' })
  @ApiOperation({
    description:
      'Registers a new account, starts a session and sends a verification email. The response never includes the password hash.',
    operationId: 'signUp',
    summary: 'Create an account',
  })
  @ApiErrorResponses({
    403: 'Sign-in refused for a cross-origin request',
    409: 'An account with this email already exists',
    422: 'The request body failed validation',
  })
  async signUp(@Body({ schema: signUpSchema }) body: SignUpDto) {
    const user = await this.credentialsService.register(body);

    await this.signInService.signIn(user.id, { method: 'password' });

    await this.emailVerificationService.send(user);

    return user;
  }

  // oxlint-disable-next-line ts-js/member-ordering
  @Public()
  @Throttle({
    account: { limit: 5, ttl: minutes(15) },
    default: { limit: 30, ttl: minutes(15) },
  })
  @Post('sign-in')
  @HttpCode(HttpStatus.OK)
  @ApiResponses(signInResultSchema, { [HttpStatus.OK]: 'The session was started' })
  @ApiOperation({
    description:
      'Verifies the credentials and starts a session. When MFA is enrolled, `mfaRequired` is `true` and the session stays pending until the second factor is completed.',
    operationId: 'signIn',
    summary: 'Sign in with email and password',
  })
  @ApiErrorResponses({
    [HttpStatus.UNAUTHORIZED]: 'Invalid email or password',
    [HttpStatus.FORBIDDEN]: 'Sign-in refused for a cross-origin request',
    [HttpStatus.UNPROCESSABLE_ENTITY]: 'The request body failed validation',
  })
  async signIn(@Body({ schema: signInSchema }) body: SignInDto) {
    const user = await this.credentialsService.verify(body.email, body.password);
    if (!user) throw new UnauthorizedException('Invalid email or password');

    const { session } = await this.signInService.signIn(user.id, { method: 'password' });
    return { mfaRequired: session.mfa === 'pending' };
  }
}
