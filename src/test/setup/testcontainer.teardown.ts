import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import * as path from 'node:path';

type TestContainerState = {
  containerId: string;
};

const statePath = path.join(
  process.cwd(),
  '.tmp',
  'testcontainers',
  'postgres.json'
);

export default async function teardownTestContainer(): Promise<void> {
  if (!existsSync(statePath)) {
    return;
  }

  const state = JSON.parse(
    readFileSync(statePath, 'utf8')
  ) as TestContainerState;

  if (state.containerId) {
    try {
      execFileSync('docker', ['rm', '-f', state.containerId], {
        stdio: 'ignore',
      });
    } catch {
      // Container may already be removed by Ryuk.
    }
  }

  rmSync(statePath, { force: true });
}
