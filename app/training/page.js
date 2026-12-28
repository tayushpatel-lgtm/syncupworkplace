import { requireUser } from '../../lib/auth';
import { prisma } from '../../lib/db';
import { trainingFor } from '../../lib/training';
import Shell from '../../components/Shell';
import { PageHead, Card, Empty } from '../../components/ui';
import TrainingList from './TrainingList';

export const dynamic = 'force-dynamic';

export default async function TrainingPage() {
  const user = await requireUser();

  const modules = await prisma.trainingModule.findMany({
    where: trainingFor(user),
    orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    include: { progress: { where: { userId: user.id }, select: { learned: true } } },
  });
  const items = modules.map((m) => ({
    id: m.id,
    title: m.title,
    description: m.description || '',
    kind: m.kind,
    videoUrl: m.videoUrl,
    wordLimit: m.wordLimit,
    department: m.department,
    done: m.progress.length > 0,
    learned: m.progress[0]?.learned || '',
  }));
  const done = items.filter((i) => i.done).length;

  const groups = [
    ['For everyone', items.filter((i) => !i.department)],
    [user.department, items.filter((i) => i.department)],
  ].filter(([, list]) => list.length > 0);

  return (
    <Shell user={user}>
      <PageHead title="Training" subtitle={items.length ? `${done} of ${items.length} done` : undefined} />
      {groups.length === 0 && (
        <Card>
          <Empty>No training has been added for you yet.</Empty>
        </Card>
      )}
      {groups.map(([title, list]) => (
        <Card key={title} title={title}>
          <TrainingList items={list} />
        </Card>
      ))}
    </Shell>
  );
}
