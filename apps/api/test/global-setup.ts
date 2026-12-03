import { execSync } from 'node:child_process';
import { applyTestEnv } from './test-env';

/** Once before all e2e tests: bring the test database up to the latest migration. */
export default function globalSetup(): void {
  applyTestEnv();
  execSync('npx prisma migrate deploy', {
    cwd: `${__dirname}/..`,
    env: process.env,
    stdio: 'ignore',
  });
}
