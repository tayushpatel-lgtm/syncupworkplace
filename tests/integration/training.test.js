import { describe, it, expect, beforeAll } from 'vitest';
import { api, page, loginAsCeo, createPerson, testDb } from './helpers.js';

const VIDEO = 'https://youtu.be/dQw4w9WgXcQ';
const words = (n) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');

describe('training', () => {
  let ceo;
  let tech;
  let sales;
  const add = (body) => api('/api/training', { method: 'POST', cookie: ceo, body });
  const finish = (id, person, body = {}) =>
    api(`/api/training/${id}/complete`, { method: 'POST', cookie: person.cookie, body });

  beforeAll(async () => {
    ceo = await loginAsCeo();
    tech = await createPerson(ceo, { department: 'Tech' });
    sales = await createPerson(ceo, { department: 'Sales' });
  });

  it('only lets admins manage modules', async () => {
    const body = { title: 'Nope', kind: 'TASK' };
    expect((await api('/api/training', { method: 'POST', cookie: tech.cookie, body })).status).toBe(403);
    expect((await add({ title: 'Bad link', kind: 'VIDEO', videoUrl: 'https://vimeo.com/1' })).status).toBe(400);
  });

  it('shows department modules only to that department', async () => {
    const { json } = await add({ title: 'Tech only module', kind: 'TASK', department: 'Tech' });
    await add({ title: 'Common module', kind: 'TASK' });

    const techPage = (await page('/training', { cookie: tech.cookie })).text;
    const salesPage = (await page('/training', { cookie: sales.cookie })).text;
    expect(techPage).toContain('Tech only module');
    expect(techPage).toContain('Common module');
    expect(salesPage).not.toContain('Tech only module');
    expect(salesPage).toContain('Common module');
    expect((await finish(json.id, sales)).status).toBe(404);
  });

  it('needs 50 words to finish a video, and keeps the first answer', async () => {
    const { json } = await add({ title: 'Watch this', kind: 'VIDEO', videoUrl: VIDEO });
    expect((await finish(json.id, tech, { learned: words(49) })).status).toBe(400);
    expect((await finish(json.id, tech, { learned: words(50) })).status).toBe(200);
    await finish(json.id, tech, { learned: `changed ${words(50)}` });

    const row = await testDb.trainingProgress.findFirst({ where: { moduleId: json.id, userId: tech.id } });
    expect(row.learned).toBe(words(50));
    const undo = await api(`/api/training/${json.id}/complete`, { method: 'DELETE', cookie: tech.cookie });
    expect(undo.status).toBe(400);
  });

  it('makes the notes optional when the word limit is off', async () => {
    const { json } = await add({ title: 'Short video', kind: 'VIDEO', videoUrl: VIDEO, wordLimit: false });
    expect((await finish(json.id, tech, { learned: 'nice' })).status).toBe(200);
    expect((await finish(json.id, sales)).status).toBe(200);
    const learned = async (p) =>
      (await testDb.trainingProgress.findFirst({ where: { moduleId: json.id, userId: p.id } })).learned;
    expect(await learned(tech)).toBe('nice');
    expect(await learned(sales)).toBe(null);

    // Editing something else leaves it off; it can be turned back on.
    const edit = (body) => api(`/api/training/${json.id}`, { method: 'PATCH', cookie: ceo, body });
    await edit({ title: 'Renamed video' });
    const stored = () => testDb.trainingModule.findUnique({ where: { id: json.id } });
    expect((await stored()).wordLimit).toBe(false);
    await edit({ wordLimit: true });
    expect((await stored()).wordLimit).toBe(true);
  });

  it('takes a written answer of any length, but not an empty one', async () => {
    const { json } = await add({ title: 'Rate it', kind: 'QUESTION' });
    expect((await finish(json.id, tech, { learned: '  ' })).status).toBe(400);
    expect((await finish(json.id, tech, { learned: '10' })).status).toBe(200);
    const row = await testDb.trainingProgress.findFirst({ where: { moduleId: json.id, userId: tech.id } });
    expect(row.learned).toBe('10');
    expect((await page('/training', { cookie: tech.cookie })).text).toContain('Rate it');
  });

  it('ticks and unticks a task', async () => {
    const { json } = await add({ title: 'Tick me', kind: 'TASK' });
    const count = () => testDb.trainingProgress.count({ where: { moduleId: json.id } });
    expect((await finish(json.id, tech)).status).toBe(200);
    expect(await count()).toBe(1);
    await api(`/api/training/${json.id}/complete`, { method: 'DELETE', cookie: tech.cookie });
    expect(await count()).toBe(0);
  });

  it('edits and deletes a module', async () => {
    const { json } = await add({ title: 'Before', kind: 'TASK' });
    await api(`/api/training/${json.id}`, { method: 'PATCH', cookie: ceo, body: { title: 'After' } });
    expect((await testDb.trainingModule.findUnique({ where: { id: json.id } })).title).toBe('After');
    expect((await api(`/api/training/${json.id}`, { method: 'DELETE', cookie: ceo })).status).toBe(200);
    expect((await api(`/api/training/${json.id}`, { method: 'DELETE', cookie: ceo })).status).toBe(404);
  });
});
