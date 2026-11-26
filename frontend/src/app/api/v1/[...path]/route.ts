import { handleApiRequest } from "@/lib/server-api";

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

export async function GET(req: Request, context: RouteContext) {
  const { path } = await context.params;
  return handleApiRequest(req, path);
}

export async function POST(req: Request, context: RouteContext) {
  const { path } = await context.params;
  return handleApiRequest(req, path);
}

export async function PATCH(req: Request, context: RouteContext) {
  const { path } = await context.params;
  return handleApiRequest(req, path);
}

export async function DELETE(req: Request, context: RouteContext) {
  const { path } = await context.params;
  return handleApiRequest(req, path);
}
