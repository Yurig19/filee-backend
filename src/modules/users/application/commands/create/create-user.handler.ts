import { INJECTION_TOKENS } from '@/modules/roles/domain/constants/injection-token';
import { IRoleRepository } from '@/modules/roles/domain/interfaces/role-repository.interface';
import { UserMapper } from '@/modules/users/domain/mappers/user.mapper';
import { BadRequestException, ConflictException, Inject } from '@nestjs/common';
import {
  CommandHandler,
  EventPublisher,
  type ICommandHandler,
} from '@nestjs/cqrs';
import { INJECTION_TOKENS as INJECTION_TOKENS_USER } from '../../../domain/constants/injection-token';
import { UserEntity } from '../../../domain/entities/user.entity';
import { UserCreatedDomainEvent } from '../../../domain/events/user-created.domain-event';
import { IUserRepository } from '../../../domain/interfaces/user-repository.interface';
import type { ReadUserDto } from '../../dtos/read-user.dto';
import { CreateUserCommand } from './create-user.command';

@CommandHandler(CreateUserCommand)
export class CreateUserHandler implements ICommandHandler<CreateUserCommand> {
  private readonly userMapper = new UserMapper();

  constructor(
    @Inject(INJECTION_TOKENS_USER.USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(INJECTION_TOKENS.ROLE_REPOSITORY)
    private readonly roleRepository: IRoleRepository,
    private readonly publisher: EventPublisher
  ) {}

  /**
   * Handles the create user command by validating email uniqueness and creating a new user.
   * @param command Create user command containing user data
   * @returns Created user data
   */
  async execute(command: CreateUserCommand): Promise<ReadUserDto> {
    const { createUserDto } = command;

    const emailExists = await this.userRepository.countByEmail(
      createUserDto.email
    );
    if (emailExists > 0) {
      throw new ConflictException('User already exists with this email.');
    }

    const role = await this.roleRepository.findByType(createUserDto.role);
    if (!role) {
      throw new BadRequestException('Role not found');
    }

    const userEntity = this.publisher.mergeObjectContext(
      await UserEntity.create({
        name: createUserDto.name,
        email: createUserDto.email,
        password: createUserDto.password,
        roleUuid: role.uuid,
      })
    );

    const persistenceData = this.userMapper.toPersistence(userEntity);

    const savedUser = await this.userRepository.create({
      name: persistenceData.name,
      email: persistenceData.email,
      password: persistenceData.password,
      roleUuid: persistenceData.roleUuid,
    });

    if (!savedUser) {
      throw new BadRequestException(
        'User could not be created. Please verify the provided data.'
      );
    }

    const readUser = this.userMapper.prismaToReadDTO(savedUser);

    userEntity.apply(
      new UserCreatedDomainEvent(
        readUser.uuid,
        readUser.name,
        readUser.email,
        readUser.role ?? null,
        readUser.roleUuid,
        readUser.createdAt.toISOString()
      )
    );
    userEntity.commit();

    return readUser;
  }
}
