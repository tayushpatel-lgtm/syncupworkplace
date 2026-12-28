import { splitLinks } from '../lib/links';

/** Plain text, with any web address in it clickable. Opens in a new tab. */
export default function LinkedText({ text }) {
  return splitLinks(text).map((part, i) =>
    part.link ? (
      <a
        key={i}
        href={part.text}
        target="_blank"
        rel="noreferrer"
        style={{ textDecoration: 'underline', overflowWrap: 'anywhere' }}
      >
        {part.text}
      </a>
    ) : (
      part.text
    ),
  );
}
