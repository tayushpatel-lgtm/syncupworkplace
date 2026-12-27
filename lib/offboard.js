import { prisma } from './db';
import { buildPlan } from './day';
import { dayDate, dayKey } from './dates';
import { sendDirectMessage, tasksTransferredDm } from './slack';

/** Everything not finished — blocked work still has to go somewhere. */
export const UNFINISHED = { not: 'COMPLETED' };

export function unfinishedTaskCount(userId) {
  return prisma.task.count({ where: { assigneeId: userId, status: UNFINISHED } });
}

/**
 * Clear someone's unfinished tasks, by handing them all to one colleague or by
 * deleting them. Completed tasks always stay, so past work keeps its record.
 * With `deactivate`, sign-in is closed in the same transaction: a person is
 * never left half-removed.
 */
export async function clearTasks(person, { action, toId, by, deactivate = false }) {
  let receiver = null;
  if (action === 'transfer') {
    if (!toId || toId === person.id) return { error: 'Pick who takes over the tasks.', status: 400 };
    receiver = await prisma.user.findFirst({ where: { id: String(toId), active: true } });
    if (!receiver) return { error: 'That person is not here.', status: 400 };
  } else if (action !== 'delete') {
    return { error: 'Choose whether to transfer or delete the tasks.', status: 400 };
  }

  const count = await prisma.$transaction(async (tx) => {
    const tasks = await tx.task.findMany({
      where: { assigneeId: person.id, status: UNFINISHED },
      select: { id: true },
    });
    const ids = tasks.map((t) => t.id);

    // Take the unticked points off their plan from today on; earlier days are history.
    await tx.planPoint.deleteMany({
      where: { userId: person.id, taskId: { in: ids }, done: false, date: { gte: dayDate(dayKey()) } },
    });
    if (receiver) {
      await tx.task.updateMany({ where: { id: { in: ids } }, data: { assigneeId: receiver.id } });
    } else {
      await tx.task.deleteMany({ where: { id: { in: ids } } });
    }
    if (deactivate) await tx.user.update({ where: { id: person.id }, data: { active: false } });
    return ids.length;
  });

  if (receiver && count > 0) {
    await buildPlan(receiver, dayKey());
    await sendDirectMessage('assign', receiver, tasksTransferredDm(count, person, by));
  }
  return { count };
}
