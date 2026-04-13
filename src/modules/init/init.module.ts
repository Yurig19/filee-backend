import { Module } from '@nestjs/common';
import { EmailTemplateModule } from '../email-template/email-template.module';
import { RolesModule } from '../roles/roles.module';
import { UserModule } from '../users/users.module';
import { InitService } from './init.service';

@Module({
  imports: [RolesModule, UserModule, EmailTemplateModule],
  providers: [InitService],
})
export class InitModule {}
