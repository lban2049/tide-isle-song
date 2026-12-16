import { useState } from 'react';
import type { FishVisualKind, LandAnimalKind } from '../game/types';
import { getCreatureSpriteUrl } from '../game/spriteStore';

interface CreatureBadgeSvgProps {
  kind: FishVisualKind | LandAnimalKind;
  primaryColor: string;
  secondaryColor?: string;
  accentColor?: string;
  className?: string;
  muted?: boolean;
}

export function CreatureBadgeSvg({
  kind,
  primaryColor,
  secondaryColor = '#ffffff',
  accentColor = '#241d17',
  className = 'w-11 h-11',
  muted = false,
}: CreatureBadgeSvgProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const spriteUrl = getCreatureSpriteUrl(kind);

  if (!imgFailed && spriteUrl) {
    return (
      <img
        src={spriteUrl}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${className} object-contain select-none ${
          muted ? 'grayscale opacity-55 contrast-75' : ''
        }`}
      />
    );
  }

  const ink = '#241d17';

  if (kind === 'manta') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path
          d="M24 9 C18 16 8 18 5 25 C12 27 17 30 22 33 L24 42 L26 33 C31 30 36 27 43 25 C40 18 30 16 24 9 Z"
          fill={primaryColor}
          stroke={ink}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <ellipse cx="19" cy="21" rx="3.2" ry="1.8" fill={secondaryColor} />
        <ellipse cx="29" cy="21" rx="3.2" ry="1.8" fill={secondaryColor} />
      </svg>
    );
  }

  if (kind === 'egret') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <line x1="21" y1="30" x2="20" y2="42" stroke="#2c312e" strokeWidth="2" strokeLinecap="round" />
        <line x1="26" y1="30" x2="27" y2="41" stroke="#2c312e" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="21" cy="28" rx="11" ry="6.5" fill={primaryColor} stroke={ink} strokeWidth="2" />
        <path d="M27 25 C31 20 26 15 31 12" fill="none" stroke={primaryColor} strokeWidth="4.5" strokeLinecap="round" />
        <path d="M27 25 C31 20 26 15 31 12" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="31" cy="12" r="3.8" fill={primaryColor} stroke={ink} strokeWidth="1.8" />
        <polygon points="34,11 43,13 34,14" fill={accentColor} stroke={ink} strokeWidth="1.4" />
        <circle cx="32.2" cy="11.5" r="1" fill={ink} />
      </svg>
    );
  }

  if (kind === 'cat') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path d="M13 32 C6 28 7 18 14 19" fill="none" stroke={primaryColor} strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="23" cy="31" rx="10" ry="7" fill={primaryColor} stroke={ink} strokeWidth="2" />
        <polygon points="24,18 22,10 29,15" fill={primaryColor} stroke={ink} strokeWidth="1.8" />
        <polygon points="33,15 38,10 37,18" fill={primaryColor} stroke={ink} strokeWidth="1.8" />
        <circle cx="30" cy="21" r="7" fill={primaryColor} stroke={ink} strokeWidth="2" />
        <circle cx="28" cy="20" r="1.2" fill={ink} />
        <circle cx="33" cy="20" r="1.2" fill={ink} />
        <circle cx="30.5" cy="22.5" r="1.1" fill="#e57373" />
      </svg>
    );
  }

  if (kind === 'deer') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path d="M28 13 L25 6 M32 13 L35 6" stroke="#5a3d25" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="21" cy="30" rx="11" ry="6.8" fill={primaryColor} stroke={ink} strokeWidth="2" />
        <circle cx="17" cy="28" r="1.6" fill={accentColor} />
        <circle cx="22" cy="27" r="1.6" fill={accentColor} />
        <circle cx="20" cy="32" r="1.4" fill={accentColor} />
        <path d="M27 28 L31 17 L34 18 L31 30 Z" fill={primaryColor} stroke={ink} strokeWidth="1.8" />
        <ellipse cx="34" cy="17" rx="5.5" ry="4" fill={primaryColor} stroke={ink} strokeWidth="1.8" />
        <circle cx="35" cy="16" r="1.1" fill={ink} />
        <circle cx="39" cy="17.5" r="1.3" fill={ink} />
      </svg>
    );
  }

  if (kind === 'fox') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path d="M16 32 C6 28 7 16 14 16 C18 19 19 26 16 32 Z" fill={primaryColor} stroke={ink} strokeWidth="2" />
        <circle cx="12" cy="18" r="3" fill={accentColor} />
        <ellipse cx="24" cy="31" rx="9" ry="6.5" fill={primaryColor} stroke={ink} strokeWidth="2" />
        <polygon points="24,18 22,10 29,15" fill={primaryColor} stroke={ink} strokeWidth="1.8" />
        <polygon points="32,15 37,10 36,18" fill={primaryColor} stroke={ink} strokeWidth="1.8" />
        <path d="M24 21 Q31 14 40 22 Q31 27 24 21 Z" fill={primaryColor} stroke={ink} strokeWidth="2" />
        <circle cx="31" cy="20" r="1.2" fill={ink} />
        <circle cx="39" cy="22" r="1.4" fill={ink} />
      </svg>
    );
  }

  if (kind === 'crab') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path d="M12 28 L6 33 M13 31 L8 37 M36 28 L42 33 M35 31 L40 37" stroke="#992e25" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="22" cy="29" rx="10" ry="6.8" fill={primaryColor} stroke={ink} strokeWidth="2" />
        <line x1="18" y1="23" x2="18" y2="17" stroke={ink} strokeWidth="1.8" />
        <line x1="26" y1="23" x2="26" y2="17" stroke={ink} strokeWidth="1.8" />
        <circle cx="18" cy="16" r="1.8" fill={ink} />
        <circle cx="26" cy="16" r="1.8" fill={ink} />
        <ellipse cx="35" cy="19" rx="8" ry="5.5" transform="rotate(-18 35 19)" fill={accentColor} stroke={ink} strokeWidth="2" />
      </svg>
    );
  }

  if (kind === 'frog') {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <ellipse cx="24" cy="36" rx="16" ry="5.5" fill="#73b865" stroke={ink} strokeWidth="1.6" />
        <ellipse cx="24" cy="28" rx="10" ry="7" fill={primaryColor} stroke={ink} strokeWidth="2" />
        <ellipse cx="30" cy="29" rx="4.2" ry="3.4" fill={accentColor} stroke={ink} strokeWidth="1.5" />
        <circle cx="21" cy="20" r="3.4" fill="#f8e16c" stroke={ink} strokeWidth="1.8" />
        <circle cx="28" cy="20" r="3.4" fill="#f8e16c" stroke={ink} strokeWidth="1.8" />
        <circle cx="22" cy="20" r="1.4" fill={ink} />
        <circle cx="29" cy="20" r="1.4" fill={ink} />
      </svg>
    );
  }

  // Default hand-inked fish portrait (koi, mandarin, trout, dace, mudskipper, seabass, clownfish, bluetang, tuna)
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        d="M15 24 L6 16 Q9 24 6 32 Z"
        fill={kind === 'bluetang' ? secondaryColor : primaryColor}
        stroke={ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M42 24 C36 14 22 14 14 24 C22 34 36 34 42 24 Z"
        fill={primaryColor}
        stroke={ink}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {kind === 'clownfish' && (
        <>
          <rect x="29" y="16.5" width="3.5" height="15" fill="#ffffff" stroke={ink} strokeWidth="1.2" />
          <rect x="21" y="17" width="3.5" height="14" fill="#ffffff" stroke={ink} strokeWidth="1.2" />
        </>
      )}
      {kind === 'koi' && (
        <>
          <ellipse cx="29" cy="22" rx="4.5" ry="3.2" fill={secondaryColor} />
          <ellipse cx="21" cy="25" rx="3.2" ry="2.4" fill={secondaryColor} />
        </>
      )}
      {kind === 'trout' && <rect x="18" y="22.5" width="18" height="3" rx="1.5" fill={secondaryColor} />}
      {kind === 'bluetang' && <ellipse cx="26" cy="24" rx="7" ry="2.6" fill={accentColor} />}
      {kind === 'tuna' && <rect x="18" y="24.5" width="19" height="4" rx="2" fill={secondaryColor} />}
      <circle cx="35.5" cy="22.5" r="1.8" fill={ink} />
    </svg>
  );
}
