import { requireAdmin } from '../../../lib/auth';
import { prisma } from '../../../lib/db';
import { getSettings } from '../../../lib/settings';
import { mayTake } from '../../../lib/training';
import Shell from '../../../components/Shell';
import { PageHead } from '../../../components/ui';
import TrainingManager from './TrainingManager';

export const dynamic = 'force-dynamic';

export default async function AdminTrainingPage() {
  const user = await requireAdmin();
  const settings = await getSettings();

  const [modules, people] = await Promise.all([
    prisma.trainingModule.findMany({ orderBy: [{ order: 'asc' }, { createdAt: 'asc' }] }),
    prisma.user.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        department: true,
        trainingProgress: { select: { moduleId: true, learned: true, completedAt: true } },
      },
    }),
  ]);

  // Only what each person is meant to take now, so moving department never
  // leaves someone on "4 of 3".
  const team = people.map((p) => {
    const byModule = new Map(p.trainingProgress.map((t) => [t.moduleId, t]));
    return {
      id: p.id,
      name: p.name,
      department: p.department || '',
      items: modules
        .filter((m) => mayTake(p, m))
        .map((m) => {
          const progress = byModule.get(m.id);
          return {
            id: m.id,
            title: m.title,
            done: !!progress,
            learned: progress?.learned || '',
            completedOn: progress ? progress.completedAt.toISOString().slice(0, 10) : '',
          };
        }),
    };
  });

  return (
    <Shell user={user}>
      <PageHead title="Training" subtitle={`${modules.length} module${modules.length === 1 ? '' : 's'}`} />
      <TrainingManager
        modules={modules.map((m) => ({
          id: m.id,
          title: m.title,
          description: m.description || '',
          kind: m.kind,
          videoUrl: m.videoUrl || '',
          wordLimit: m.wordLimit,
          department: m.department || '',
        }))}
        team={team}
        departments={settings.departments}
      />
    </Shell>
  );
}
