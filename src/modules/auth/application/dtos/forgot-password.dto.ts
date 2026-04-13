import { ApiParamDecorator } from '@/core/decorators/api-param.decorator';
import { IsEmail } from 'class-validator';

/**
 * Data transfer object for ForgotPassword operations.
 */
export class ForgotPasswordDto {
  @ApiParamDecorator({
    type: String,
    required: true,
    description: 'User email address',
    example: 'user@example.com',
  })
  @IsEmail({}, { message: 'Email must be a valid email address.' })
  email: string;
}
