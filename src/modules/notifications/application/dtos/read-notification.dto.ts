import { ApiParamDecorator } from '@/core/decorators/api-param.decorator';

export class ReadNotificationDto {
  @ApiParamDecorator({
    description: 'Notification UUID',
    required: true,
    type: String,
    isUuid: true,
  })
  uuid: string;

  @ApiParamDecorator({
    description: 'Notification event type',
    required: true,
    type: String,
    example: 'user.created.v1',
  })
  type: string;

  @ApiParamDecorator({
    description: 'Notification title',
    required: true,
    type: String,
    example: 'Conta criada',
  })
  title: string;

  @ApiParamDecorator({
    description: 'Notification message',
    required: true,
    type: String,
    example: 'Sua conta foi criada com sucesso.',
  })
  message: string;

  @ApiParamDecorator({
    description: 'Raw payload from source event',
    required: false,
    type: Object,
  })
  payload: Record<string, unknown> | null;

  @ApiParamDecorator({
    description: 'Read status',
    required: true,
    type: Boolean,
    example: false,
  })
  isRead: boolean;

  @ApiParamDecorator({
    description: 'Read timestamp',
    required: false,
    type: Date,
  })
  readAt: Date | null;

  @ApiParamDecorator({
    description: 'Owner user UUID',
    required: false,
    type: String,
    isUuid: true,
  })
  userUuid: string | null;

  @ApiParamDecorator({
    description: 'Creation date',
    required: true,
    type: Date,
  })
  createdAt: Date;

  @ApiParamDecorator({
    description: 'Update date',
    required: true,
    type: Date,
  })
  updatedAt: Date;
}
