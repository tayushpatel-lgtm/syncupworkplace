import { describe, it, expect, beforeAll } from 'vitest';
import { api, loginAsCeo, createPerson, testDb } from './helpers.js';

describe('removing someone who holds tasks', () => {
  let ceo;

  beforeAll(async () => {
    ceo = await loginAsCeo();
  });

  /** One open, one blocked, one completed. */
  async function leaver() {
    const person = await createPerson(ceo);
    const ids = {};
    for (const status of ['PENDING', 'BLOCKED', 'COMPLETED']) {
      const { json } = await api('/api/tasks', {
        method: 'POST',
        cookie: ceo,
        body: { title: `${status} task`, assigneeId: person.id },
      });
      await testDb.task.update({ where: { id: json.id }, data: { status } });
      ids[status] = json.id;
    }
    return { person, ids };
  }

  const clear = (person, body, cookie = ceo) =>
    api(`/api/people/${person.id}/tasks`, { method: 'POST', cookie, body });
  const active = async (person) => (await testDb.user.findUnique({ where: { id: person.id } })).active;

  it('refuses to deactivate until the tasks are dealt with', async () => {
    const { person } = await leaver();
    const res = await api(`/api/people/${person.id}`, { method: 'PATCH', cookie: ceo, body: { active: false } });
    expect(res.status).toBe(409);
    expect(await active(person)).toBe(true);
  });

  it('transfers unfinished tasks and keeps completed ones', async () => {
    const { person, ids } = await leaver();
    const receiver = await createPerson(ceo);
    const res = await clear(person, { action: 'transfer', toId: receiver.id, deactivate: true });
    expect(res.json.count).toBe(2);
    expect(await active(person)).toBe(false);

    const owner = async (id) => (await testDb.task.findUnique({ where: { id } })).assigneeId;
    expect(await owner(ids.PENDING)).toBe(receiver.id);
    expect(await owner(ids.BLOCKED)).toBe(receiver.id);
    expect(await owner(ids.COMPLETED)).toBe(person.id);

    const points = await testDb.planPoint.findMany({ where: { taskId: ids.PENDING } });
    expect(points.map((p) => p.userId)).toEqual([receiver.id]);
  });

  it('deletes unfinished tasks and keeps completed ones', async () => {
    const { person, ids } = await leaver();
    expect((await clear(person, { action: 'delete', deactivate: true })).json.count).toBe(2);
    const left = await testDb.task.findMany({ where: { assigneeId: person.id } });
    expect(left.map((t) => t.id)).toEqual([ids.COMPLETED]);
    expect(await active(person)).toBe(false);
  });

  it('changes nothing when the choice is invalid or the caller may not', async () => {
    const { person } = await leaver();
    const admin = await createPerson(ceo, { role: 'ADMIN' });
    expect((await clear(person, { deactivate: true })).status).toBe(400);
    expect((await clear(person, { action: 'transfer', toId: person.id, deactivate: true })).status).toBe(400);
    expect((await clear(person, { action: 'delete' }, person.cookie)).status).toBe(403);
    expect((await clear(admin, { action: 'delete', deactivate: true }, admin.cookie)).status).toBe(400);
    expect(await active(person)).toBe(true);
    expect(await testDb.task.count({ where: { assigneeId: person.id } })).toBe(3);
  });
});
