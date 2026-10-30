import { getPayload } from 'payload';
import config from '@payload-config';

/**
 * POST /api/verify-user
 *
 * Body: { "apiKey": string }
 * Responds with `true` if the key belongs to a user, otherwise `false`.
 */
export async function POST(request: Request): Promise<Response> {
  let apiKey: unknown;
  
  // first check all data for verification is present
  try {
    const json = await request.json();
    ({ apiKey } = json);
  } catch {
    return Response.json({verified: false}, { status: 401 });
  }


  if (typeof apiKey !== 'string' || apiKey.length === 0) {
    return Response.json({verified: false}, { status: 401 });
  }



  const payload = await getPayload({ config });
  // verify the key. if valid return the user.
  // if invalid return 401, if exception return 500
  try {
    
    // Reuse Payload's API-key strategy so the lookup matches how the REST API authenticates.
    const headers = new Headers({ Authorization: `users API-Key ${apiKey}` });
    const { user } = await payload.auth({ headers });
    
    const verified = Boolean(user);
    const ResponseObject = {
      verified,
      name: verified && user?.name,
      email: verified && user?.email,
    }
    return Response.json(ResponseObject, { status: verified ? 200 : 401 });
  } catch (error) {
    payload.logger.error({ err: error }, 'Error verifying API key');
    return Response.json({verified: false}, { status: 500 });
  }
}
