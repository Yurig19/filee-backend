import { AppConfigModule } from '@/core/config/env';
import { AuditsModule } from '@/modules/audits/audits.module';
import { AuthModule } from '@/modules/auth/auth.module';
import { EmailTemplateModule } from '@/modules/email-template/email-template.module';
import { FileModule } from '@/modules/files/files.module';
import { LogsModule } from '@/modules/error-logs/logs.module';
import { RolesModule } from '@/modules/roles/roles.module';
import { UserModule } from '@/modules/users/users.module';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { Test, TestingModule } from '@nestjs/testing';
import { setupTestEnv } from '@/test/setup/test-env';

/**
 * Executes createE2EApp.
 * @returns The result of createE2EApp.
 */
export const createE2EApp = async (): Promise<INestApplication> => {
  setupTestEnv();

  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [
      AppConfigModule,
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
