export const LEGACY_ID: string;
export function nativeId(value: unknown): value is string;
export function publicHttps(value: unknown): value is string;
export function validate(args: {
  env: Record<string, string | undefined>;
  expo: { android?: { package?: string }; ios?: { bundleIdentifier?: string } };
  target: string;
  store?: boolean;
  storeLinks?: boolean;
  allowDemo?: boolean;
  services?: unknown;
}): string[];
