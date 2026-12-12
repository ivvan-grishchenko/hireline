import type { NestExpressApplication } from '@nestjs/platform-express';
import type { OpenAPIObject } from '@nestjs/swagger';

import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import packageJson from '../package.json' with { type: 'json' };

class Openapi {
  static setup(app: NestExpressApplication): OpenAPIObject {
    const documentConfig = new DocumentBuilder()
      .setTitle(packageJson.name)
      .setDescription(packageJson.description)
      .setVersion(packageJson.version)
      .addBearerAuth()
      // Default session cookie name of @nestjs/authentication.
      .addCookieAuth('__Host-sid')
      .addTag('Auth', 'General sign up and sign in operations')
      .build();

    return SwaggerModule.createDocument(app, documentConfig);
  }
}

export { Openapi };
