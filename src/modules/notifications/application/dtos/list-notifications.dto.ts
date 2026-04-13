import { ApiParamDecorator } from '@/core/decorators/api-param.decorator';
import { PaginatedResponseDto } from '@/core/dtos/pagination.dto';
import { ReadNotificationDto } from './read-notification.dto';

export class ListNotificationsDto extends PaginatedResponseDto<ReadNotificationDto> {
  @ApiParamDecorator({
    description: 'List of notifications',
    required: false,
    type: [ReadNotificationDto],
  })
  declare data: ReadNotificationDto[];
}
