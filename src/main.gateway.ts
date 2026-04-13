import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import * as ngrok from '@ngrok/ngrok';
import { apiReference } from '@scalar/nestjs-api-reference';
import helmet from 'helmet';
import { Logger as PinoLogger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { EnvSchema } from './core/config/env/env.schema';

export async function bootstrapGateway() {
  let app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(PinoLogger));

  const logger = new Logger('GatewayBootstrap');
  const configService = app.get(ConfigService<EnvSchema>);

  const uploadPath = configService.get<string>('UPLOAD_PATH', 'uploads');
  const apiVersion = configService.get<string>('API_VERSION', 'v1');
  const frontendUrl = configService.get<string>(
    'FRONTEND_URL',
    'http://localhost:3000'
  );
  const corsAllowedOrigins = configService.get<string>('CORS_ALLOWED_ORIGINS');
  const allowedOrigins = corsAllowedOrigins
    ? corsAllowedOrigins
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean)
    : [frontendUrl];
  const enableHttps = configService.get<boolean>('ENABLE_HTTPS') === true;
  const enableNgrok = configService.get<boolean>('ENABLE_NGROK') === true;
  const nodeEnv = configService.get<string>('NODE_ENV');
  const ngrokToken = configService.get<string>('NGROK_AUTHTOKEN');
  const port = configService.get<number>('PORT', enableHttps ? 8443 : 8080);

  const keyPath = configService.get<string>('HTTPS_KEY_PATH');
  const certPath = configService.get<string>('HTTPS_CERT_PATH');
  const httpsOptions = {};

  if (enableHttps && keyPath && certPath) {
    try {
      Object.assign(httpsOptions, {
        httpsOptions: {
          key: readFileSync(join(process.cwd(), keyPath)),
          cert: readFileSync(join(process.cwd(), certPath)),
        },
      });
      logger.log('✅ HTTPS enabled using provided certificates.');
    } catch (err) {
      logger.error('❌ Failed to load HTTPS certificates:', err.message);
    }
  }

  if (Object.keys(httpsOptions).length > 0) {
    await app.close();
    app = await NestFactory.create(AppModule, httpsOptions);
  }

  app.use(helmet());
  app.setGlobalPrefix(`api/${apiVersion}`);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    })
  );

  // biome-ignore lint/suspicious/noExplicitAny: express-only capability
  if (typeof (app as any).useStaticAssets === 'function') {
    (app as NestExpressApplication).useStaticAssets(
      join(process.cwd(), uploadPath),
      {
        prefix: `/${uploadPath}/`,
      }
    );
  } else {
    logger.warn('Static assets middleware not available on this adapter.');
  }

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked: ${origin}`));
      }
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  });

  if (nodeEnv !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Template API')
      .setDescription('The Template API description')
      .setVersion(apiVersion)
      .addTag('Template')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        'access-token'
      )
      .build();

    const document = SwaggerModule.createDocument(app, config);

    app.getHttpAdapter().get('/swagger.json', (_, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.send(document);
    });

    app.getHttpAdapter().get(`/api/${apiVersion}/redoc`, (_, res) => {
      const html = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
      res.setHeader('Content-Type', 'text/html');
      res.send(html);
    });

    app.use(
      `/api/${apiVersion}/docs`,
      apiReference({
        spec: {
          content: document,
        },
      })
    );
  }

  await app.listen(port);

  const protocol = enableHttps ? 'https' : 'http';
  const serverUrl = `${protocol}://localhost:${port}`;
  const baseUrl = `${serverUrl}/api/${apiVersion}`;
  const notificationsPort = configService.get<string>(
    'NOTIFICATIONS_PORT',
    '8090'
  );

  const line = '─'.repeat(60);
  logger.log(line);
  logger.log(`🚀  API Gateway      → ${baseUrl}`);
  logger.log(`📘  Swagger / Docs   → ${baseUrl}/docs`);
  logger.log(`❤️   Health check     → ${baseUrl}/health/ready`);
  logger.log(
    `🔌  Notifications WS → ws://localhost:${notificationsPort}/notifications`
  );
  if (nodeEnv !== 'production') {
    logger.log(`📄  OpenAPI JSON     → ${serverUrl}/swagger.json`);
  }
  logger.log(line);

  let listener: Awaited<ReturnType<typeof ngrok.connect>> | null = null;

  if (enableNgrok) {
    try {
      if (!ngrokToken) {
        logger.warn('⚠️ NGROK_AUTHTOKEN not provided — skipping Ngrok.');
      } else {
        listener = await ngrok.connect({
          addr: port,
          authtoken: ngrokToken,
        });

        const publicUrl = listener.url();
        logger.log(line);
        logger.log(`🌍  Ngrok tunnel     → ${publicUrl}`);
        logger.log(`🔗  Ngrok API        → ${publicUrl}/api/${apiVersion}`);
        logger.log(
          `📘  Ngrok Docs       → ${publicUrl}/api/${apiVersion}/docs`
        );
        logger.log(line);
      }
    } catch (err) {
      logger.error('❌ Failed to start Ngrok:', err.message);
    }
  }

  const shutdown = async () => {
    logger.log('🛑 Shutting down API Gateway...');

    if (listener) {
      try {
        await listener.close();
      } catch (err) {
        logger.warn('⚠️ Failed to close Ngrok tunnel:', err.message);
      }
    }

    await app.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrapGateway();
