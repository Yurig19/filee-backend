import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { HealthService } from './health.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('live')
  @ApiOperation({
    summary: 'Liveness probe',
    description:
      'Returns 200 when the process is running. Used by container orchestrators to know if the app needs to be restarted.',
    operationId: 'healthLive',
  })
  @ApiOkResponse({
    description: 'Application is alive',
    schema: {
      example: { status: 'ok', timestamp: '2026-04-05T22:00:00.000Z' },
    },
  })
  live(): { status: 'ok'; timestamp: string } {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  @ApiOperation({
    summary: 'Readiness probe',
    description:
      'Returns 200 when all dependencies (database, RabbitMQ) are reachable. Returns 503 if any required dependency is down.',
    operationId: 'healthReady',
  })
  @ApiOkResponse({
    description: 'Application is ready to receive traffic',
    schema: {
      example: {
        status: 'ok',
        checks: { database: true, rabbitmq: true, redis: true },
      },
    },
  })
  @ApiServiceUnavailableResponse({
    description: 'One or more dependencies are unavailable',
    schema: {
      example: {
        status: 'error',
        checks: { database: false, rabbitmq: true, redis: true },
      },
    },
  })
  async ready(): Promise<{
    status: 'ok';
    checks: { database: boolean; rabbitmq: boolean; redis: boolean };
  }> {
    const readiness = await this.healthService.readiness();

    if (!readiness.ready) {
      throw new ServiceUnavailableException({
        status: 'error',
        checks: {
          database: readiness.database,
          rabbitmq: readiness.rabbitmq,
          redis: readiness.redis,
        },
      });
    }

    return {
      status: 'ok',
      checks: {
        database: readiness.database,
        rabbitmq: readiness.rabbitmq,
        redis: readiness.redis,
      },
    };
  }
}
