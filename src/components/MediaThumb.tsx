import React, { useState } from 'react';
import { Film, Image as ImageIcon } from 'lucide-react';
import { MediaItem } from '../types/album';

interface MediaThumbProps {
  item: MediaItem;
  className?: string;
  filterCss?: string;
  autoPlayVideo?: boolean;
}

export const MediaThumb: React.FC<MediaThumbProps> = ({
  item,
  className = '',
  filterCss,
  autoPlayVideo = false,
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`w-full h-full bg-zinc-900 flex flex-col items-center justify-center p-4 text-center ${className}`}
      >
        {item.type === 'video' ? (
          <Film className="w-6 h-6 text-zinc-500 mb-2" />
        ) : (
          <ImageIcon className="w-6 h-6 text-zinc-500 mb-2" />
        )}
        <span className="text-xs text-zinc-400 truncate max-w-full">
          {item.caption || item.name}
        </span>
      </div>
    );
  }

  if (item.type === 'video') {
    return (
      <video
        src={item.url}
        muted
        playsInline
        loop
        autoPlay={autoPlayVideo}
        preload="metadata"
        onError={() => setHasError(true)}
        style={filterCss ? { filter: filterCss } : undefined}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <img
      src={item.url}
      alt={item.caption || item.name}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      style={filterCss ? { filter: filterCss } : undefined}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};
