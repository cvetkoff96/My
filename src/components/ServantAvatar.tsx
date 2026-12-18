import { useEffect, useState } from 'react';
import { PORTRAIT_IMAGES } from '../data/presets';

interface ServantAvatarProps {
  src: string;
  alt: string;
  className?: string;
}

export function ServantAvatar({ src, alt, className = 'w-full h-full object-cover' }: ServantAvatarProps) {
  const [imgSrc, setImgSrc] = useState(src || PORTRAIT_IMAGES.knight);

  useEffect(() => {
    setImgSrc(src || PORTRAIT_IMAGES.knight);
  }, [src]);

  return (
    <img
      src={imgSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (imgSrc !== PORTRAIT_IMAGES.knight) {
          setImgSrc(PORTRAIT_IMAGES.knight);
        }
      }}
      className={className}
    />
  );
}
