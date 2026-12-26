import { accounts } from './site-accounts';

const refuse = (status: number, error: string, message: string) =>
  Response.json({ error, message }, { status, headers: { 'cache-control': 'no-store' } });

/**
 * In front of every address that spends on the AI: null for a signed-in person, else the refusal
 * to send. If we cannot tell who is asking, nobody gets through.
 */
export async function refuseUnlessSignedIn(): Promise<Response | null> {
  try {
    const person = await accounts.user();
    return person && !person.anonymous ? null : refuse(401, 'sign_in_required', 'Sign in to ask.');
  } catch (e) {
    console.error('ask: could not check who is signed in', e);
    return refuse(503, 'sign_in_unavailable', 'Sign-in is not available right now. Try again in a few minutes.');
  }
}
