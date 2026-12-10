import { cp, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const frameworkRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = resolve(frameworkRoot, '..');
const motionSource = resolve(repositoryRoot, 'vendor/workout-motion');
const motionTarget = resolve(frameworkRoot, 'src/lib/domain/workoutMotion');

await mkdir(motionTarget, { recursive: true });
await cp(resolve(motionSource, 'dist'), motionTarget, { recursive: true, force: true });
await Promise.all(['LICENSE', 'NOTICE'].map((file) => cp(resolve(motionSource, file), resolve(motionTarget, file), { force: true })));
