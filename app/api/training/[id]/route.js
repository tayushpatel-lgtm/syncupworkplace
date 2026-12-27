import { prisma } from '../../../../lib/db';
import { apiUser } from '../../../../lib/auth';
import { parseTrainingInput } from '../../../../lib/training';

const GONE = { error: 'That module is gone.' };

export async function PATCH(request, { params }) {
  const { error } = await apiUser({ admin: true });
  if (error) return error;

  const { id } = await params;
  const existing = await prisma.trainingModule.findUnique({ where: { id } });
  if (!existing) return Response.json(GONE, { status: 404 });

  const body = await request.json().catch(() => ({}));
  const parsed = parseTrainingInput({ ...existing, ...body });
  if (parsed.error) return Response.json({ error: parsed.error }, { status: 400 });

  await prisma.trainingModule.update({ where: { id }, data: parsed.data });
  return Response.json({ ok: true });
}

export async function DELETE(request, { params }) {
  const { error } = await apiUser({ admin: true });
  if (error) return error;

  const { id } = await params;
  const { count } = await prisma.trainingModule.deleteMany({ where: { id } });
  if (!count) return Response.json(GONE, { status: 404 });
  return Response.json({ ok: true });
}
