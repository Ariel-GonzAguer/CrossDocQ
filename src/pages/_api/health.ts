import { subqConfig } from '../../lib/subq.ts';

export const GET = async (): Promise<Response> => {
  const config = subqConfig();
  return Response.json({
    ok: config.hasKey,
    model: config.model,
    baseUrl: config.baseUrl,
    hasKey: config.hasKey,
  });
};
