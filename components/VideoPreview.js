'use client';

import { useState } from 'react';
import { youtubeId } from '../lib/training';
import { Icon } from './Icons';

/** The video's own still, swapped for the player on click so a long list stays light. */
export default function VideoPreview({ url, title }) {
  const id = youtubeId(url);
  const [playing, setPlaying] = useState(null);
  if (!id) return null;

  return (
    <div className="video-preview">
      {playing === id ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title || 'Training video'}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlaying(id)} aria-label={`Play ${title || 'video'}`}>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="video-play">
            <Icon.play width={22} height={22} fill="currentColor" />
          </span>
        </button>
      )}
    </div>
  );
}
