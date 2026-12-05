export function handleDiaryApi(req: {
  method: string;
  path: string;
  body: unknown;
  ip: string;
  env: Record<string, string | undefined>;
}): Promise<{ status: number; json: unknown }>;
