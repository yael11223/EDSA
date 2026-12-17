import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { parseEnv } from '../validators/env-schema.js';

// La ruta no depende del directorio desde el que se invocó node.
dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)), quiet: true });

export const env = parseEnv(process.env);
