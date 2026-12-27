import { prisma } from '../../../../../lib/db';
import { apiUser } from '../../../../../lib/auth';
import { clearTasks } from '../../../../../lib/offboard';

/**
 * Transfer or delete everything someone has unfinished.
 * { action: 'transfer' | 'delete', toId?, deactivate? }
 */
export async function POST(request, { params }) {
  const { user, error } = await apiUser({ admin: true });
  if (error) return error;

  const { id } = await params;
  const person = await prisma.user.findUnique({ where: { id } });
  if (!person) return Response.json({ error: 'No such person.' }, { status: 404 });

  const body = await request.json().catch(() => ({}));
  if (id === user.id) {
    return Response.json({ error: 'You cannot remove yourself.' }, { status: 400 });
  }
  if (person.role === 'CEO' && user.role !== 'CEO') {
    return Response.json({ error: 'Only the CEO can do that.' }, { status: 403 });
  }

  const result = await clearTasks(person, {
    action: body.action,
    toId: body.toId,
    by: user,
    deactivate: body.deactivate === true,
  });
  if (result.error) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ ok: true, count: result.count });
}
