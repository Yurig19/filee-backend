import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  Counter,
  Histogram,
  Registry,
  collectDefaultMetrics,
} from 'prom-client';

@Injectable()
export class MetricsService implements OnModuleInit {
  readonly registry = new Registry();

  readonly httpRequestsTotal = new Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status'],
    registers: [this.registry],
  });

  readonly httpRequestDurationMs = new Histogram({
    name: 'http_request_duration_ms',
    help: 'HTTP request duration in milliseconds',
    labelNames: ['method', 'route'],
    buckets: [10, 50, 100, 250, 500, 1000, 2500, 5000],
    registers: [this.registry],
  });

  readonly messagingEventsPublishedTotal = new Counter({
    name: 'messaging_events_published_total',
    help: 'Total number of published messaging events',
    labelNames: ['event', 'status'],
    registers: [this.registry],
  });

  readonly messagingEventsConsumedTotal = new Counter({
    name: 'messaging_events_consumed_total',
    help: 'Total number of consumed messaging events',
    labelNames: ['event', 'status'],
    registers: [this.registry],
  });

  readonly messagingEventsFailedTotal = new Counter({
    name: 'messaging_events_failed_total',
    help: 'Total number of failed messaging events',
    labelNames: ['event', 'stage'],
    registers: [this.registry],
  });

  readonly messagingEventsRetriedTotal = new Counter({
    name: 'messaging_events_retried_total',
    help: 'Total number of retried messaging events',
    labelNames: ['event', 'stage'],
    registers: [this.registry],
  });

  onModuleInit(): void {
    collectDefaultMetrics({ register: this.registry });
  }

  incrementHttpRequests(method: string, route: string, status: number): void {
    this.httpRequestsTotal.inc({
      method: method.toUpperCase(),
      route,
      status: String(status),
    });
  }

  observeHttpDuration(method: string, route: string, durationMs: number): void {
    this.httpRequestDurationMs.observe(
      { method: method.toUpperCase(), route },
      durationMs
    );
  }

  incrementPublishedEvent(event: string, status: 'success' | 'error'): void {
    this.messagingEventsPublishedTotal.inc({ event, status });
  }

  incrementConsumedEvent(
    event: string,
    status: 'success' | 'error' | 'dropped'
  ): void {
    this.messagingEventsConsumedTotal.inc({ event, status });
  }

  incrementFailedEvent(event: string, stage: 'publish' | 'consume'): void {
    this.messagingEventsFailedTotal.inc({ event, stage });
  }

  incrementRetriedEvent(event: string, stage: 'publish' | 'consume'): void {
    this.messagingEventsRetriedTotal.inc({ event, stage });
  }

  async toPrometheus(): Promise<string> {
    return this.registry.metrics();
  }
}
