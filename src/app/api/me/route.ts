import { getCurrentUser } from '@/lib/auth';
import { isStaff } from '@/lib/permissions';

export async function GET() {
  const user = await getCurrentUser();
  return Response.json(user ? { signedIn: true, staff: isStaff(user.role), name: user.name.split(' ')[0] } : { signedIn: false }, { headers: { 'Cache-Control': 'private, no-store' } });
}
