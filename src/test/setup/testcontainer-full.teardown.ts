import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import * as path from 'node:path';

type FullContainerState = {
  postgresContainerId: string;
  rabbitmqContainerId: string;
};

const statePath = path.join(
  process.cwd(),
  '.tmp',
  'testcontainers',
  'full.json'
);

export default async function teardownFullContainers(): Promise<void> {
  if (!existsSync(statePath)) {
    return;
  }

  const state = JSON.parse(
    readFileSync(statePath, 'utf8')
  ) as FullContainerState;

  for (const id of [state.postgresContainerId, state.rabbitmqContainerId]) {
    if (!id) continue;
    try {
      execFileSync('docker', ['rm', '-f', id], { stdio: 'ignore' });
    } catch {
      // Container may already be removed by Ryuk.
    }
  }

  rmSync(statePath, { force: true });
}
