import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { NullToEmptyInterceptor } from './common/interceptors/null-to-empty.interceptor';
import helmet from 'helmet';
import { NestExpressApplication } from '@nestjs/platform-express';

function assertSecurityConfig() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set. Refusing to start.');
  }
  if (process.env.NODE_ENV === 'production' && secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters in production.');
  }
}

async function bootstrap() {
  assertSecurityConfig();
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Behind the Next.js rewrite or a load balancer, every request arrives from the proxy.
  // Trusting it lets rate limiting see each visitor's own IP instead of one shared IP.
  // TRUST_PROXY: number of proxy hops (default 1), or "false" to turn off.
  const trustProxy = process.env.TRUST_PROXY ?? '1';
  if (trustProxy !== 'false') {
    app.set(
      'trust proxy',
      /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy,
    );
  }

  // Security: HTTP headers
  app.use(helmet());

  // CORS: Allow frontend origins
  const allowedOrigins = process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(',')
    : ['http://localhost:3000', 'http://localhost:3001'];
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
  });

  // Validation & Error Handling
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new NullToEmptyInterceptor());
  app.setGlobalPrefix('api');

  // Swagger setup
  const config = new DocumentBuilder()
    .setTitle('JoyfulPath API')
    .setDescription('The JoyfulPath Backend API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  // API docs are useful in development but list every route, so they stay off in production.
  if (
    process.env.NODE_ENV !== 'production' ||
    process.env.ENABLE_API_DOCS === 'true'
  ) {
    SwaggerModule.setup('api/docs', app, document);
  }

  await app.listen(process.env.PORT || 3001, '0.0.0.0');
}
void bootstrap();
