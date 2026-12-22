import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';

/**
 * Validates the JWT cookie to establish a server-side session.
 */
export async function auth() {
  try {
    const cookieStore = await cookies();
    
    // First try the real token (JWT)
    const token = cookieStore.get('ACCESS_TOKEN')?.value;
    if (token && process.env.JWT_SECRET) {
      // Verify the signature: an unverified token could claim any role.
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET));
      const parsed: any = payload;
      if (parsed.typ ? parsed.typ === 'access' : !!parsed.role) {
        return {
          user: {
            id: parsed.sub,
            role: parsed.role,
            email: parsed.email,
            name: parsed.username,
            accountStatus: parsed.accountStatus || 'active',
            isProfileComplete: parsed.isProfileComplete || false,
          }
        };
      }
    }

    // No token — unauthenticated
    return null;
  } catch (err) {
    console.error('auth() error:', err);
    return null;
  }
}
