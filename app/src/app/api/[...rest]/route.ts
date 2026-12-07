// Any other /api address: a JSON 404 that says where the API is.
import { problem } from '@/lib/trial-db';

const notFound = (req: Request) =>
  problem(404, 'no_such_endpoint', `${new URL(req.url).pathname} is not an endpoint of this API.`, 'The endpoints are /api/v2/search, /api/v2/suggest and /api/v2/doc; see /openapi.json or /developers.');

export const GET = notFound;
export const POST = notFound;
export const PUT = notFound;
export const DELETE = notFound;
export const PATCH = notFound;
