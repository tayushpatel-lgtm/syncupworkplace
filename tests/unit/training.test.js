import { describe, it, expect } from 'vitest';
import { countWords, mayTake, parseTrainingInput, youtubeId } from '../../lib/training';

describe('youtubeId', () => {
  it.each([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30s',
    'youtube.com/watch?list=abc&v=dQw4w9WgXcQ',
    'https://youtu.be/dQw4w9WgXcQ?si=xyz',
    'https://m.youtube.com/shorts/dQw4w9WgXcQ',
    'https://www.youtube.com/embed/dQw4w9WgXcQ',
    'https://www.youtube.com/live/dQw4w9WgXcQ',
  ])('reads %s', (url) => expect(youtubeId(url)).toBe('dQw4w9WgXcQ'));

  it.each(['', 'hello', 'https://vimeo.com/123', 'https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ', 'https://youtu.be/short', 'javascript:alert(1)'])(
    'refuses %s',
    (url) => expect(youtubeId(url)).toBeNull(),
  );
});

describe('training rules', () => {
  it('counts words, not stray punctuation', () => {
    expect(countWords('  one, two -  three\n... चार ')).toBe(4);
    expect(countWords('')).toBe(0);
  });

  it('shows common modules to everyone and department ones to that department', () => {
    expect(mayTake({ department: null }, { department: null })).toBe(true);
    expect(mayTake({ department: 'Tech' }, { department: 'Tech' })).toBe(true);
    expect(mayTake({ department: null }, { department: 'Tech' })).toBe(false);
  });

  it('drops the link from a task and requires one for a video', () => {
    expect(parseTrainingInput({ title: 'A', kind: 'TASK', videoUrl: 'https://youtu.be/dQw4w9WgXcQ' }).data.videoUrl).toBeNull();
    expect(parseTrainingInput({ title: 'A', kind: 'VIDEO', videoUrl: 'nope' }).error).toBeTruthy();
  });
});
