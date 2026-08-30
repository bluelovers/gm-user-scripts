
import { resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export const __ROOT = resolve(__dirname);

export const __SRC = resolve(__ROOT, 'src');
export const __DIST = resolve(__ROOT, 'dist');

export const __TEST = resolve(__ROOT, 'test');

export const __TEST_TEMP = resolve(__TEST, 'temp');

export const __TEST_FIXTURE = resolve(__TEST, 'fixture');
