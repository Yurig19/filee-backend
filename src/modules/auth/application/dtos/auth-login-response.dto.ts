import { ApiParamDecorator } from '@/core/decorators/api-param.decorator';
import { ReadUserDto } from '@/modules/users/application/dtos/read-user.dto';

export class AuthLoginResponseDto {
  @ApiParamDecorator({
    type: String,
    required: true,
    description: 'Short-lived JWT access token (15 min)',
    example:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyVXVpZCI6IjEyM2U0NTY3LWU4OWItMTJkMy1hNDU2LTQyNjYxNDE3NDAwMCIsImlhdCI6MTYxNjIzOTAyMn0.1',
  })
  accessToken: string;

  @ApiParamDecorator({
    type: String,
    required: true,
    description:
      'Long-lived refresh token (7 days). Send to POST /auth/refresh to rotate.',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  refreshToken: string;

  @ApiParamDecorator({
    type: () => ReadUserDto,
    required: true,
    description: 'Authenticated user details',
    example: ReadUserDto,
  })
  user: ReadUserDto;
}
