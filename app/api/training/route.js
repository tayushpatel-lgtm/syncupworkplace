import { prisma } from '../../../lib/db';
import { apiUser } from '../../../lib/auth';
import { parseTrainingInput } from '../../../lib/training';

export async function POST(request) {
  const { user, error } = await apiUser({ admin: true });
  if (error) return error;

  const parsed = parseTrainingInput(await request.json().catch(() => ({})));
  if (parsed.error) return Response.json({ error: parsed.error }, { status: 400 });

  const last = await prisma.trainingModule.findFirst({ orderBy: { order: 'desc' }, select: { order: true } });
  const created = await prisma.trainingModule.create({
    data: { ...parsed.data, order: (last?.order || 0) + 1, createdById: user.id },
  });
  return Response.json({ ok: true, id: created.id });
}
