import { ReadUserAuthDto } from '@/modules/users/application/dtos/read-user-auth.dto';
import { ExecutionContext, createParamDecorator } from '@nestjs/common';

export const GetUser = createParamDecorator(
  (data: keyof ReadUserAuthDto | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();

    const user = request.user;

    if (data) {
      if (!user) {
        return undefined;
      }
      return user[data];
    }

    return <ReadUserAuthDto>{
      uuid: user.uuid,
      name: user.name,
      email: user.email,
      role: user.roles ? user.roles.type : null,
      roleUuid: user.roleUuid,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      deletedAt: user.deletedAt,
    };
  }
);
