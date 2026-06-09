declare module '*.css';

declare module 'vite' {
  export type UserConfig = Record<string, unknown>;
  export function defineConfig(config: UserConfig): UserConfig;
}
