import { existsSync } from 'node:fs';
import path from 'node:path';

const dotenvFilePath = path.resolve(process.cwd(), '.env');
if (existsSync(dotenvFilePath)) {
  process.loadEnvFile(dotenvFilePath);
}

function readRequiredEnvVar(envVarName: string): string {
  const envVarValue = process.env[envVarName];
  if (!envVarValue) {
    throw new Error(`Missing ${envVarName}. Set it in the environment or in .env. See .env.example.`);
  }
  return envVarValue;
}

export const settings = {
  websiteUrl: readRequiredEnvVar('WEBSITE_URL'),
  apiUrl: readRequiredEnvVar('API_URL'),
};
