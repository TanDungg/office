import { useState } from 'react';
import { CHARACTERS } from '../engine/characters';
import { CharacterId } from '../engine/types';

interface CharacterAvatarProps {
  characterId: CharacterId;
  size?: number;
  variant?: 'thumb' | 'portrait' | 'fullcard';
  className?: string;
}

const AVATAR_CONFIG: Record<
  CharacterId,
  {
    bg: string;
    skin: string;
    hair: string;
    shirt: string;
    glasses?: boolean;
    tie?: boolean;
    cap?: boolean;
    bun?: boolean;
    beard?: boolean;
  }
> = {
  boss_minh: {
    bg: '#451a03',
    skin: '#f4c7a1',
    hair: '#1e293b',
    shirt: '#f59e0b',
    tie: true,
    glasses: true,
  },
  hr_lan: {
    bg: '#4c0519',
    skin: '#f9d3b4',
    hair: '#3b0764',
    shirt: '#fb7185',
    bun: true,
  },
  lead_tuan: {
    bg: '#083344',
    skin: '#ecc19c',
    hair: '#0f172a',
    shirt: '#06b6d4',
    glasses: true,
    beard: true,
  },
  peer_linh: {
    bg: '#2e1065',
    skin: '#fbd8bc',
    hair: '#4a1d96',
    shirt: '#a78bfa',
  },
  intern_nam: {
    bg: '#064e3b',
    skin: '#f4c7a1',
    hair: '#27272a',
    shirt: '#34d399',
    cap: true,
  },
  client_bao: {
    bg: '#431407',
    skin: '#e7b992',
    hair: '#292524',
    shirt: '#fb923c',
    tie: true,
  },
  finance_mai: {
    bg: '#042f2e',
    skin: '#f6d0b1',
    hair: '#1f2937',
    shirt: '#2dd4bf',
    glasses: true,
    bun: true,
  },
  guard_hung: {
    bg: '#0c4a6e',
    skin: '#deb089',
    hair: '#94a3b8',
    shirt: '#38bdf8',
    cap: true,
    beard: true,
  },
};

function FallbackSvgAvatar({
  characterId,
  className,
  size,
}: {
  characterId: CharacterId;
  className?: string;
  size?: number;
}) {
  const cfg = AVATAR_CONFIG[characterId];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" fill={cfg.bg} />
      <path d="M12 64C12 51.8497 20.9543 44 32 44C43.0457 44 52 51.8497 52 64H12Z" fill={cfg.shirt} />
      {cfg.tie && <path d="M30 44H34L35 55L32 59L29 55L30 44Z" fill="#1e293b" />}
      {cfg.bun && <circle cx="32" cy="14" r="7" fill={cfg.hair} />}
      <circle cx="32" cy="29" r="13" fill={cfg.skin} />
      {cfg.cap ? (
        <>
          <path d="M18 25C18 17 24 13 32 13C40 13 46 17 46 25H18Z" fill={cfg.shirt} />
          <path d="M17 24H48C48 26.2 46 27 42 27H17V24Z" fill="#0f172a" opacity="0.45" />
        </>
      ) : (
        <path
          d="M19 27C19 18.7157 24.8203 14 32 14C39.1797 14 45 18.7157 45 27C42.5 22 38 20 32 20C26 20 21.5 22 19 27Z"
          fill={cfg.hair}
        />
      )}
      <circle cx="27" cy="29" r="1.8" fill="#0f172a" />
      <circle cx="37" cy="29" r="1.8" fill="#0f172a" />
      {cfg.glasses && (
        <g stroke="#e2e8f0" strokeWidth="1.6">
          <rect x="22.5" y="25.5" width="8" height="6.5" rx="2" fill="rgba(255,255,255,0.12)" />
          <rect x="33.5" y="25.5" width="8" height="6.5" rx="2" fill="rgba(255,255,255,0.12)" />
          <line x1="30.5" y1="28.5" x2="33.5" y2="28.5" />
        </g>
      )}
      {cfg.beard && <path d="M23 34C24.5 39 28 41 32 41C36 41 39.5 39 41 34" stroke={cfg.hair} strokeWidth="2.5" strokeLinecap="round" />}
      <path d="M28.5 35.5C29.8 37 34.2 37 35.5 35.5" stroke="#7c2d12" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function CharacterAvatar({
  characterId,
  size = 56,
  variant = 'thumb',
  className = '',
}: CharacterAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const profile = CHARACTERS[characterId];

  if (variant === 'fullcard') {
    if (imgError) {
      return (
        <FallbackSvgAvatar
          characterId={characterId}
          className={`h-full w-full object-cover ${className}`}
        />
      );
    }
    return (
      <img
        src={profile.portraitSrc}
        alt={profile.name.en}
        onError={() => setImgError(true)}
        draggable={false}
        className={`h-full w-full object-cover object-top select-none ${className}`}
      />
    );
  }

  const roundedClass = variant === 'portrait' ? 'rounded-2xl' : 'rounded-xl';

  if (imgError) {
    return (
      <FallbackSvgAvatar
        characterId={characterId}
        size={size}
        className={`shrink-0 ${roundedClass} shadow-inner ${className}`}
      />
    );
  }

  return (
    <img
      src={profile.portraitSrc}
      alt={profile.name.en}
      width={size}
      height={size}
      onError={() => setImgError(true)}
      draggable={false}
      style={{ width: size, height: size }}
      className={`shrink-0 ${roundedClass} object-cover object-top shadow-inner select-none ${className}`}
    />
  );
}
