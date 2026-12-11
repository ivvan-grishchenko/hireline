import type { StandardSchemaSerializerContextOptions } from '@nestjs/common';

import { HttpStatus, SerializeOptions, applyDecorators } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse } from '@nestjs/swagger';

const successResponse = {
  [HttpStatus.OK]: ApiOkResponse,
  [HttpStatus.CREATED]: ApiCreatedResponse,
} as const;

type ApiSuccessStatus = keyof typeof successResponse;
type ApiSuccessDescriptions = Partial<Record<ApiSuccessStatus, string>>;

const ApiResponses = (
  schema: StandardSchemaSerializerContextOptions['schema'],
  responses: ApiSuccessDescriptions,
) => {
  const decorators = Object.entries(responses).map(([status, description]) => {
    const statusCode = Number(status) as ApiSuccessStatus;
    const Decorator = successResponse[statusCode];

    return Decorator({ description, standardSchema: schema });
  });

  return applyDecorators(SerializeOptions({ schema }), ...decorators);
};

export { ApiResponses };
