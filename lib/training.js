// Shared by the server and the browser, so both count words the same way.

export const MIN_LEARNED_WORDS = 50;
export const TRAINING_KINDS = ['TASK', 'VIDEO', 'QUESTION'];

/** How much has to be written to finish a module. A task needs nothing. */
export function minWords({ kind, wordLimit }) {
  if (kind === 'VIDEO') return wordLimit === false ? 0 : MIN_LEARNED_WORDS;
  return kind === 'QUESTION' ? 1 : 0;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = ['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'];

/** The 11-character video id from any usual YouTube link, or null. */
export function youtubeId(input) {
  const raw = String(input || '').trim();
  if (!raw) return null;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const parts = url.pathname.split('/').filter(Boolean);

  let id = null;
  if (host === 'youtu.be') id = parts[0];
  else if (YOUTUBE_HOSTS.includes(host)) {
    if (parts[0] === 'watch') id = url.searchParams.get('v');
    else if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) id = parts[1];
  }
  return id && VIDEO_ID.test(id) ? id : null;
}

/** Words that contain a letter or number — stray punctuation does not count. */
export function countWords(text) {
  return String(text || '')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Common modules, plus the ones for this person's department. */
export function trainingFor(user) {
  return { OR: [{ department: null }, ...(user.department ? [{ department: user.department }] : [])] };
}

export function mayTake(user, module) {
  return !module.department || module.department === user.department;
}

/** Validate the admin form. Returns { data } or { error }. */
export function parseTrainingInput(body) {
  const title = String(body.title || '').trim();
  if (!title) return { error: 'Give the module a title.' };
  if (!TRAINING_KINDS.includes(body.kind)) return { error: 'Choose a task, a video or a question.' };

  let videoUrl = null;
  if (body.kind === 'VIDEO') {
    const id = youtubeId(body.videoUrl);
    if (!id) return { error: 'That is not a YouTube video link.' };
    videoUrl = `https://www.youtube.com/watch?v=${id}`;
  }
  return {
    data: {
      title,
      description: String(body.description || '').trim() || null,
      kind: body.kind,
      videoUrl,
      wordLimit: body.kind !== 'VIDEO' || body.wordLimit !== false,
      department: String(body.department || '').trim() || null,
    },
  };
}
