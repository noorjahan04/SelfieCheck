import { cpSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const target = new URL('../public/mediapipe/wasm', import.meta.url);

try {
  const source = join(dirname(require.resolve('@mediapipe/tasks-vision')), 'wasm');
  if (existsSync(source)) cpSync(source, target, { recursive: true });
} catch {
  console.warn('MediaPipe not installed yet, skipping wasm copy.');
}
