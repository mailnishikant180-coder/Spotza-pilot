import { BRAND } from '@/src/constants/brand';
import { env } from './env';

export interface AppConfig {
  brandName: string;
  tagline: string;
  environment: string;
  isDevelopment: boolean;
}

export const appConfig: AppConfig = {
  brandName: env.appName || BRAND.name,
  tagline: BRAND.tagline,
  environment: env.appEnv,
  isDevelopment: env.isDevelopment,
};
