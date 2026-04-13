import { AuditsModule } from '@/modules/audits/audits.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { EmailTemplateModule } from '@/modules/email-template/email-template.module';
import { LogsModule } from '@/modules/error-logs/logs.module';
import { FileModule } from '@/modules/files/files.module';
import { RolesModule } from '@/modules/roles/roles.module';
import { UserModule } from '@/modules/users/users.module';
import { setupTestEnv } from '@/test/setup/test-env';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { Test, TestingModule } from '@nestjs/testing';

/**
 * Executes createE2EApp.
 * @returns The result of createE2EApp.
 */
export const createE2EApp = async (): Promise<INestApplication> => {
  setupTestEnv();
  const { AppConfigModule } = require('@/core/config/env');
  const {
    ObservabilityModule,
  } = require('@/core/observability/observability.module');
  const {
    EventContractsModule,
  } = require('@/core/messaging/contracts/event-contracts.module');

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [
      AppConfigModule,
      ObservabilityModule,
      EventContractsModule,
      CqrsModule,
      UserModule,
      RolesModule,
      AuthModule,
      FileModule,
      AuditsModule,
      LogsModule,
      EmailTemplateModule,
    ],
  }).compile();

  const app = moduleFixture.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ transform: true }));
  await app.init();

  return app;
};
