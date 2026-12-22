import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

/**
 * Role hierarchy for route-level access control.
 * This mirrors the definitions in lib/rbac.ts but runs in Edge middleware
 * (no Prisma access), so we use simple string checks.
 */

// Roles that can access /admin/* dashboard pages
const ADMIN_DASHBOARD_ROLES = ['admin'];

// Roles that can access /priest/* dashboard pages
const PRIEST_DASHBOARD_ROLES = ['priest', 'admin'];

// Roles that can access /instructor/* dashboard pages
const INSTRUCTOR_DASHBOARD_ROLES = ['instructor', 'admin', 'priest'];

/** Every signed-in area of the app and who may open it (null = any signed-in user). */
const PROTECTED_SECTIONS: { prefix: string; roles: string[] | null }[] = [
  { prefix: '/admin', roles: ADMIN_DASHBOARD_ROLES },
  { prefix: '/priest', roles: PRIEST_DASHBOARD_ROLES },
  { prefix: '/instructor', roles: INSTRUCTOR_DASHBOARD_ROLES },
  // parents, plus priest/admin for support
  { prefix: '/parent', roles: ['parent', 'admin', 'priest'] },
  // students, plus staff for observation
  { prefix: '/student', roles: ['student', 'admin', 'priest', 'instructor'] },
  // staff-only student detail pages
  { prefix: '/students', roles: ['admin', 'priest', 'instructor'] },
  { prefix: '/complete-profile', roles: null },
  { prefix: '/change-password', roles: null },
];

export default async function proxy(request: NextRequest) {
  const locale = request.cookies.get('NEXT_LOCALE')?.value || 'ar';
  
  request.headers.set('X-Next-Intl-Locale', locale);
  
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });
  
  response.headers.set('X-Next-Intl-Locale', locale);

  let user: any = null;

  // Always check for a real token
  const token = request.cookies.get('ACCESS_TOKEN')?.value;
  if (token) {
    try {
      if (!process.env.JWT_SECRET) {
        console.error('CRITICAL ERROR: JWT_SECRET is not set in Edge Middleware environment.');
        // Fast fail, don't try to verify with an empty secret
        throw new Error('Missing JWT_SECRET configuration');
      }
      const secret = new TextEncoder().encode(process.env.JWT_SECRET);
      const { payload } = await jwtVerify(token, secret);
      // Only access tokens count as a session (not password-reset tokens signed with the same secret).
      const isAccess = payload.typ ? payload.typ === 'access' : !!payload.role && !payload.purpose;
      user = isAccess ? payload : null;
    } catch (e) {
      console.warn('Failed to verify JWT in middleware:', (e as Error).message);
    }
  }

  const pathname = request.nextUrl.pathname;
  const isAuth = !!user;
  const userRole = user?.role || 'student';

  // ─── 1. Redirect logged-in users away from /login only (Keep / public for landing page) ───
  if (token && isAuth && pathname === '/login') {
    const redirectPath = getRoleDashboard(userRole);
    return NextResponse.redirect(new URL(redirectPath, request.url));
  }

  // ─── Profile Completion Flow ─────────────────────────────────────────────────
  // (Password change comes first, so the two redirects can't bounce between each other.)
  if (isAuth && userRole === 'student' && user?.forcePasswordChange !== true) {
    if (user?.isProfileComplete === false && pathname !== '/complete-profile') {
      return NextResponse.redirect(new URL('/complete-profile', request.url));
    }
    if (user?.isProfileComplete === true && pathname === '/complete-profile') {
      return NextResponse.redirect(new URL('/student/dashboard', request.url));
    }
  }

  // ─── 2. Protect dashboard route segments ───────────────────────────────────
  const section = PROTECTED_SECTIONS.find(
    (sec) => pathname === sec.prefix || pathname.startsWith(sec.prefix + '/'),
  );

  if (section) {
    // Must be authenticated
    if (!isAuth) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Accounts given a one-time password must set their own before using the app.
    if (user?.forcePasswordChange === true && pathname !== '/change-password') {
      return NextResponse.redirect(new URL('/change-password', request.url));
    }

    if (section.roles && !section.roles.includes(userRole)) {
      return NextResponse.redirect(new URL(getRoleDashboard(userRole), request.url));
    }
  }

  return response;
}

/**
 * Returns the default dashboard path for a given role.
 */
function getRoleDashboard(role: string): string {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'priest':
      return '/priest/dashboard';
    case 'instructor':
      return '/instructor/dashboard';
    case 'parent':
      return '/parent/dashboard';
    case 'student':
    default:
      return '/student/dashboard';
  }
}

export const config = {
  matcher: ['/((?!api|_next|.*\\..*).*)'],
};
