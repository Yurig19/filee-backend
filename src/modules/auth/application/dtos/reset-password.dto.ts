import { ApiParamDecorator } from '@/core/decorators/api-param.decorator';
import { IsUUID, MinLength } from 'class-validator';

/**
 * Data transfer object for ResetPassword operations.
 */
export class ResetPasswordDto {
  @ApiParamDecorator({
    type: String,
    description: 'Password reset token identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID('4', { message: 'Reset token must be a valid UUID.' })
  resetToken: string;

  @ApiParamDecorator({
    type: String,
    description: 'Password recovery code',
    example: 'ABC123',
  })
  code: string;

  @ApiParamDecorator({
    type: String,
    description: 'New user password',
    example: 'newStrongPassword123',
  })
  @MinLength(6, {
    message: 'New password must be at least 6 characters long.',
  })
  newPassword: string;
}
