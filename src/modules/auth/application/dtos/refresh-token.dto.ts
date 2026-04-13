import { ApiParamDecorator } from '@/core/decorators/api-param.decorator';

export class RefreshTokenDto {
  @ApiParamDecorator({
    type: String,
    required: true,
    description: 'Refresh token obtained from login or previous refresh',
    example: '550e8400-e29b-41d4-a716-446655440000',
    isUuid: true,
  })
  refreshToken: string;
}
