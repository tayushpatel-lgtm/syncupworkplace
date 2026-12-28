import { prisma } from '../../../../../lib/db';
import { apiUser } from '../../../../../lib/auth';
import { countWords, mayTake, minWords } from '../../../../../lib/training';

async function moduleFor(user, params) {
  const { id } = await params;
  const found = await prisma.trainingModule.findUnique({ where: { id } });
  return found && mayTake(user, found) ? found : null;
}

const GONE = { error: 'That module is not on your list.' };

export async function POST(request, { params }) {
  const { user, error } = await apiUser();
  if (error) return error;

  const found = await moduleFor(user, params);
  if (!found) return Response.json(GONE, { status: 404 });

  let learned = null;
  if (found.kind !== 'TASK') {
    const needed = minWords(found);
    const body = await request.json().catch(() => ({}));
    learned = String(body.learned || '').trim() || null;
    const words = countWords(learned);
    if (words < needed) {
      return Response.json(
        {
          error:
            found.kind === 'VIDEO'
              ? `Write at least ${needed} words about what you learnt. You have ${words}.`
              : 'Write your answer first.',
        },
        { status: 400 },
      );
    }
  }

  // Finishing twice keeps the first completion rather than overwriting it.
  await prisma.trainingProgress.upsert({
    where: { userId_moduleId: { userId: user.id, moduleId: found.id } },
    create: { userId: user.id, moduleId: found.id, learned },
    update: {},
  });
  return Response.json({ ok: true });
}

/** Untick a task. Anything finished in writing keeps what was written. */
export async function DELETE(request, { params }) {
  const { user, error } = await apiUser();
  if (error) return error;

  const found = await moduleFor(user, params);
  if (!found) return Response.json(GONE, { status: 404 });
  if (found.kind !== 'TASK') {
    return Response.json({ error: 'A written answer stays finished.' }, { status: 400 });
  }
  await prisma.trainingProgress.deleteMany({ where: { userId: user.id, moduleId: found.id } });
  return Response.json({ ok: true });
}
