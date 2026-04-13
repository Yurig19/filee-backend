import { INJECTION_TOKENS } from '@/modules/users/domain/constants/injection-token';
import { UserStatusEnum } from '@/modules/users/domain/enums/user-status.enum';
import { IUserRepository } from '@/modules/users/domain/interfaces/user-repository.interface';
import {
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    @Inject(INJECTION_TOKENS.USER_REPOSITORY)
    private readonly userRepository: IUserRepository
  ) {
    super();
  }

  /**
   * Validates JWT token and ensures the user exists in the database.
   * @param context Execution context containing the request
   * @returns True if authentication is successful, throws UnauthorizedException otherwise
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const isActivated = (await super.canActivate(context)) as boolean;

    if (!isActivated) {
      throw new UnauthorizedException('Unauthorized');
    }

    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Unauthorized');
    }

    const userData = await this.userRepository.findByUuidForGuard(user.uuid);

    if (!userData) {
      throw new UnauthorizedException(
        'User not found! Use a valid token or login again.'
      );
    }

    if (userData.status === UserStatusEnum.BLOCKED) {
      throw new ForbiddenException('Your account has been blocked.');
    }

    if (userData.status === UserStatusEnum.INACTIVE) {
      throw new ForbiddenException('Your account is inactive.');
    }

    request.user = userData;
    return true;
  }

  /**
   * Handles the request after JWT validation.
   * @param err Error object if validation failed
   * @param user User object from JWT payload
   * @returns User object if valid, throws UnauthorizedException otherwise
   */
  // biome-ignore lint/suspicious/noExplicitAny: required by passport AuthGuard signature
  handleRequest<TUser = any>(err: any, user: any): TUser {
    if (err || !user) {
      throw new UnauthorizedException('Unauthorized');
    }
    return user;
  }
}
