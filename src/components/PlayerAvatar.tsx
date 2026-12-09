import { PlayerAvatarConfig } from '../engine/types';

export type PlayerMood = 'neutral' | 'happy' | 'stressed' | 'danger';

interface PlayerAvatarProps {
  config: PlayerAvatarConfig;
  mood?: PlayerMood;
  outfitMode?: 'home_pajamas' | 'office_work';
  size?: number;
  className?: string;
}

export function PlayerAvatar({
  config,
  mood = 'neutral',
  outfitMode = 'office_work',
  size = 64,
  className = '',
}: PlayerAvatarProps) {
  const isPajamas = outfitMode === 'home_pajamas';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 rounded-2xl shadow-inner ${className}`}
      aria-hidden="true"
    >
      <rect width="80" height="80" rx="18" fill={config.bgColor} />
      <circle cx="40" cy="40" r="34" fill="white" fillOpacity="0.06" />

      {/* Back Hair for Long / Bob / Bun */}
      {config.genderStyle === 'long' && (
        <path
          d="M20 34C20 20 29 14 40 14C51 14 60 20 60 34V62C60 64 54 65 52 62V40H28V62C26 65 20 64 20 62V34Z"
          fill={config.hairColor}
        />
      )}
      {config.genderStyle === 'bob' && (
        <path
          d="M21 34C21 20 29 14 40 14C51 14 59 20 59 34V49C59 51 54 51 52 48V38H28V48C26 51 21 51 21 49V34Z"
          fill={config.hairColor}
        />
      )}
      {config.genderStyle === 'bun' && (
        <circle cx="40" cy="14" r="9" fill={config.hairColor} />
      )}

      {/* Shoulders & Shirt */}
      <path
        d="M14 80C14 64 25 55 40 55C55 55 66 64 66 80H14Z"
        fill={isPajamas ? '#93c5fd' : config.outfitColor}
      />
      {isPajamas ? (
        <>
          <rect x="20" y="65" width="40" height="3" rx="1.5" fill="#fef9c3" fillOpacity="0.9" />
          <rect x="16" y="73" width="48" height="3" rx="1.5" fill="#fef9c3" fillOpacity="0.9" />
        </>
      ) : (
        <path d="M33 55L40 63L47 55H33Z" fill="#f8fafc" fillOpacity="0.9" />
      )}

      {/* Lanyard Accessory */}
      {!isPajamas && config.accessory === 'lanyard' && (
        <>
          <path d="M32 56L40 70L48 56" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="35" y="68" width="10" height="10" rx="2" fill="#f8fafc" stroke="#0f172a" strokeWidth="1" />
          <rect x="37" y="71" width="6" height="2" rx="1" fill="#38bdf8" />
        </>
      )}

      {/* Neck */}
      <rect x="35" y="47" width="10" height="10" rx="4" fill={config.skinTone} />

      {/* Head */}
      <circle cx="40" cy="36" r="16" fill={config.skinTone} />

      {/* Front Hair Styles */}
      {config.genderStyle === 'classic' && (
        <path
          d="M24 34C24 23 31 17 40 17C49 17 56 23 56 34C53 27 47 24 40 24C33 24 27 27 24 34Z"
          fill={config.hairColor}
        />
      )}
      {config.genderStyle === 'spiky' && (
        <path
          d="M23 34L25 22L31 24L35 15L41 22L47 16L51 24L57 22L56 34C52 27 46 25 40 25C34 25 28 27 23 34Z"
          fill={config.hairColor}
        />
      )}
      {(config.genderStyle === 'long' || config.genderStyle === 'bob' || config.genderStyle === 'bun') && (
        <path
          d="M24 33C24 22 31 17 40 17C49 17 56 22 56 33C51 28 45 25 40 26C35 25 29 28 24 33Z"
          fill={config.hairColor}
        />
      )}

      {/* Headphones */}
      {config.accessory === 'headphones' && (
        <>
          <path d="M22 36C22 23 29 15 40 15C51 15 58 23 58 36" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="19" y="31" width="6" height="12" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
          <rect x="55" y="31" width="6" height="12" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
        </>
      )}

      {/* Eyes & Eyebrows by Mood */}
      {mood === 'stressed' || mood === 'danger' ? (
        <>
          <path d="M30 31L36 33" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M50 31L44 33" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="34" cy="36" r="2.2" fill="#0f172a" />
          <circle cx="46" cy="36" r="2.2" fill="#0f172a" />
          {/* Sweat drop */}
          <path d="M57 28C57 28 60 32 60 34C60 35.6 58.6 37 57 37C55.4 37 54 35.6 54 34C54 32 57 28 57 28Z" fill="#38bdf8" />
        </>
      ) : (
        <>
          <circle cx="34" cy="36" r="2.2" fill="#0f172a" />
          <circle cx="46" cy="36" r="2.2" fill="#0f172a" />
        </>
      )}

      {/* Glasses */}
      {config.glasses && (
        <g stroke="#e2e8f0" strokeWidth="1.8">
          <rect x="28.5" y="32" width="10" height="7.5" rx="2.5" fill="rgba(255,255,255,0.12)" />
          <rect x="41.5" y="32" width="10" height="7.5" rx="2.5" fill="rgba(255,255,255,0.12)" />
          <line x1="38.5" y1="35.5" x2="41.5" y2="35.5" />
        </g>
      )}

      {/* Mouth by Mood */}
      {mood === 'happy' && (
        <path d="M34 43C36 47 44 47 46 43" stroke="#7c2d12" strokeWidth="2.2" strokeLinecap="round" />
      )}
      {mood === 'neutral' && (
        <path d="M35 44C37.5 45.8 42.5 45.8 45 44" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
      )}
      {mood === 'stressed' && (
        <path d="M34 45C36.5 43.2 43.5 43.2 46 45" stroke="#7c2d12" strokeWidth="2" strokeLinecap="round" />
      )}
      {mood === 'danger' && (
        <ellipse cx="40" cy="45" rx="4" ry="2.8" fill="#7c2d12" />
      )}

      {/* Coffee cup accessory */}
      {config.accessory === 'coffee' && (
        <g>
          <rect x="55" y="61" width="13" height="15" rx="3" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
          <rect x="54" y="59" width="15" height="3.5" rx="1.5" fill="#92400e" />
          <rect x="57" y="66" width="9" height="5" rx="1" fill="#d97706" />
        </g>
      )}
    </svg>
  );
}
