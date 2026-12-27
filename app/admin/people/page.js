import { requireAdmin } from '../../../lib/auth';
import { prisma } from '../../../lib/db';
import { getSettings, capLabel } from '../../../lib/settings';
import { UNFINISHED } from '../../../lib/offboard';
import { passwordLoginEnabled } from '../../../lib/google-login';
import Shell from '../../../components/Shell';
import { PageHead } from '../../../components/ui';
import PeopleManager from './PeopleManager';

export const dynamic = 'force-dynamic';

export default async function PeoplePage() {
  const user = await requireAdmin();
  const settings = await getSettings();

  const people = await prisma.user.findMany({
    orderBy: [{ active: 'desc' }, { name: 'asc' }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      employmentType: true,
      department: true,
      title: true,
      checkInBy: true,
      minPresentMinutes: true,
      mustChangePassword: true,
      active: true,
      joinedAt: true,
      _count: { select: { assignedTasks: true } },
    },
  });

  const openCounts = await prisma.task.groupBy({
    by: ['assigneeId'],
    where: { status: { in: ['PENDING', 'PROGRESS'] } },
    _count: { _all: true },
  });
  const unfinishedCounts = await prisma.task.groupBy({
    by: ['assigneeId'],
    where: { status: UNFINISHED },
    _count: { _all: true },
  });
  const unfinishedBy = new Map(unfinishedCounts.map((c) => [c.assigneeId, c._count._all]));
  const openBy = new Map(openCounts.map((c) => [c.assigneeId, c._count._all]));

  return (
    <Shell user={user}>
      <PageHead
        title="People"
        subtitle={`${people.filter((p) => p.active).length} active · ${capLabel(settings)}`}
      />
      <PeopleManager
        people={people.map((p) => ({
          id: p.id,
          name: p.name,
          email: p.email,
          role: p.role,
          employmentType: p.employmentType,
          department: p.department || '',
          title: p.title || '',
          checkInBy: p.checkInBy || '',
          minPresentMinutes: p.minPresentMinutes ?? '',
          mustChangePassword: p.mustChangePassword,
          active: p.active,
          joinedAt: p.joinedAt.toISOString().slice(0, 10),
          openTasks: openBy.get(p.id) || 0,
          unfinishedTasks: unfinishedBy.get(p.id) || 0,
        }))}
        defaultCheckInBy={settings.defaultCheckInBy}
        defaultMinPresentMinutes={settings.minPresentMinutes}
        assignmentCap={settings.assignmentCap}
        departments={settings.departments}
        currentUserId={user.id}
        isCeo={user.role === 'CEO'}
        passwords={passwordLoginEnabled()}
      />
    </Shell>
  );
}
