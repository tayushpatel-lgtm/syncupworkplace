/** Split text into plain and link parts. Only http(s) addresses become links. */
export function splitLinks(text) {
  const parts = [];
  let plain = '';
  for (const piece of String(text || '').split(/(https?:\/\/[^\s<>"]+)/i)) {
    if (!/^https?:\/\/[^\s<>"]/i.test(piece)) {
      plain += piece;
      continue;
    }
    // Punctuation that ends the sentence isn't part of the address.
    const url = piece.replace(/[.,;:!?)\]'’”]+$/, '');
    if (plain) parts.push({ text: plain, link: false });
    parts.push({ text: url, link: true });
    plain = piece.slice(url.length);
  }
  if (plain) parts.push({ text: plain, link: false });
  return parts;
}
