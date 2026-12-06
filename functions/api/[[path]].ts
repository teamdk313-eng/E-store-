import { handleApiRequest, type CloudflareWorkerEnv } from '../../worker/apiHandler';

interface PagesFunctionContext {
  request: Request;
  env: CloudflareWorkerEnv;
  params: { path?: string | string[] };
}

export const onRequest = async (context: PagesFunctionContext): Promise<Response> => {
  return handleApiRequest(context.request, context.env);
};
