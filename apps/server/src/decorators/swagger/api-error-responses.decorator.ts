import { exceptionSchema } from '@hireline/contracts/error';
import { HttpStatus, applyDecorators } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

const errorResponse = {
  [HttpStatus.BAD_REQUEST]: ApiBadRequestResponse,
  [HttpStatus.UNAUTHORIZED]: ApiUnauthorizedResponse,
  [HttpStatus.FORBIDDEN]: ApiForbiddenResponse,
  [HttpStatus.NOT_FOUND]: ApiNotFoundResponse,
  [HttpStatus.CONFLICT]: ApiConflictResponse,
  [HttpStatus.UNPROCESSABLE_ENTITY]: ApiUnprocessableEntityResponse,
  [HttpStatus.TOO_MANY_REQUESTS]: ApiTooManyRequestsResponse,
  [HttpStatus.INTERNAL_SERVER_ERROR]: ApiInternalServerErrorResponse,
  [HttpStatus.BAD_GATEWAY]: ApiBadGatewayResponse,
} as const;

type ApiErrorStatus = keyof typeof errorResponse;
type ApiErrorDescriptions = Partial<Record<ApiErrorStatus, string>>;

const ApiErrorResponses = (errors: ApiErrorDescriptions) => {
  const decorators = Object.entries(errors).map(([status, description]) => {
    const statusCode = Number(status) as ApiErrorStatus;
    const Decorator = errorResponse[statusCode];

    return Decorator({ description, standardSchema: exceptionSchema });
  });

  return applyDecorators(...decorators);
};

const ApiUnexpectedError = () => ApiErrorResponses({ 500: 'Unexpected server error' });

const ApiValidationError = (description = 'The request body failed validation') =>
  ApiErrorResponses({ 422: description });

export type { ApiErrorDescriptions, ApiErrorStatus };
export { ApiErrorResponses, ApiUnexpectedError, ApiValidationError };
