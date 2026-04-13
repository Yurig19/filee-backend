import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';

type RequestContextStore = {
  requestId: string;
};

@Injectable()
export class RequestContextService {
  private readonly asyncLocalStorage =
    new AsyncLocalStorage<RequestContextStore>();

  runWithRequest<T>(requestId: string, callback: () => T): T {
    return this.asyncLocalStorage.run({ requestId }, callback);
  }

  getRequestId(): string | null {
    return this.asyncLocalStorage.getStore()?.requestId ?? null;
  }
}
