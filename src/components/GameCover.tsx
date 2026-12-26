import { useState } from 'react';
import { Compass, Cpu, Flame, Gamepad2, Shield, Sparkles, Swords, Trophy, Zap } from 'lucide-react';

interface GameCoverProps {
  imageUrl: string;
  title: string;
  platformName?: string;
  className?: string;
}

const ART_THEMES: Record<
  string,
  { from: string; via: string; to: string; accent: string; icon: 'shield' | 'swords' | 'zap' | 'compass' | 'cpu' | 'trophy' | 'flame' | 'gamepad' | 'sparkles'; label: string }
> = {
  'art:frost-bastion': {
    from: '#0f1d38',
    via: '#1c3b63',
    to: '#0d1629',
    accent: '#60a5fa',
    icon: 'shield',
    label: 'Strategy Edition',
  },
  'art:crown-of-ash': {
    from: '#27122f',
    via: '#4a1c3f',
    to: '#160d24',
    accent: '#f59e0b',
    icon: 'swords',
    label: 'Collector RPG',
  },
  'art:neon-drift': {
    from: '#18103c',
    via: '#3b1d78',
    to: '#110c2b',
    accent: '#38bdf8',
    icon: 'zap',
    label: 'Street Racing',
  },
  'art:iron-sovereign': {
    from: '#211c2b',
    via: '#3c314d',
    to: '#13101c',
    accent: '#e2b15b',
    icon: 'trophy',
    label: 'Grand Command',
  },
  'art:hollow-lantern': {
    from: '#102433',
    via: '#1e4259',
    to: '#0b1521',
    accent: '#34d399',
    icon: 'sparkles',
    label: 'Handcrafted Indie',
  },
  'art:helldrop-protocol': {
    from: '#1d1433',
    via: '#3c2166',
    to: '#120d26',
    accent: '#fbbf24',
    icon: 'flame',
    label: 'Tactical Co-op',
  },
  'art:psn-wallet': {
    from: '#0f2557',
    via: '#1d4ed8',
    to: '#0c1a3d',
    accent: '#93c5fd',
    icon: 'gamepad',
    label: 'Digital Wallet €50',
  },
  'art:xbox-pass': {
    from: '#0d2b1d',
    via: '#166534',
    to: '#0a1f15',
    accent: '#4ade80',
    icon: 'gamepad',
    label: '3 Months Ultimate',
  },
  'art:nintendo-card': {
    from: '#450a1a',
    via: '#991b1b',
    to: '#260812',
    accent: '#fca5a5',
    icon: 'gamepad',
    label: 'eShop Voucher $35',
  },
  'art:solstice-horizon': {
    from: '#132a3e',
    via: '#1e5b70',
    to: '#0e1d2b',
    accent: '#facc15',
    icon: 'compass',
    label: 'Sky Adventure',
  },
  'art:quantum-siege': {
    from: '#161b33',
    via: '#2c3463',
    to: '#0e1124',
    accent: '#818cf8',
    icon: 'cpu',
    label: '5v5 Tactical',
  },
  'art:aethelgard-guild': {
    from: '#261e19',
    via: '#4a3728',
    to: '#17120f',
    accent: '#fbbf24',
    icon: 'shield',
    label: 'City Builder',
  },
};

function renderArtIcon(kind: string, color: string) {
  const props = { className: 'w-11 h-11', style: { color } };
  switch (kind) {
    case 'swords':
      return <Swords {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'compass':
      return <Compass {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'trophy':
      return <Trophy {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'gamepad':
      return <Gamepad2 {...props} />;
    default:
      return <Shield {...props} />;
  }
}

export function GameCover({ imageUrl, title, platformName, className = '' }: GameCoverProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgFailed = failedUrl === imageUrl;

  const isCustomArt = !imageUrl || imageUrl.startsWith('art:') || imgFailed;

  if (!isCustomArt) {
    return (
      <img
        src={imageUrl}
        alt={title}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailedUrl(imageUrl)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const theme = ART_THEMES[imageUrl] || {
    from: '#1b1440',
    via: '#2e1f68',
    to: '#120d26',
    accent: '#9d7cff',
    icon: 'gamepad',
    label: 'Digital Key',
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-between p-5 select-none ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 80% 15%, ${theme.accent}33 0%, transparent 55%), linear-gradient(155deg, ${theme.from} 0%, ${theme.via} 55%, ${theme.to} 100%)`,
      }}
    >
      {/* Subtle geometric keyline background */}
      <svg
        aria-hidden="true"
        viewBox="0 0 300 400"
        className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
      >
        <circle cx="240" cy="70" r="110" fill="none" stroke={theme.accent} strokeWidth="1" />
        <circle cx="240" cy="70" r="72" fill="none" stroke={theme.accent} strokeWidth="0.75" strokeDasharray="4 6" />
        <path d="M0 320 L300 220" stroke={theme.accent} strokeWidth="0.8" />
        <path d="M0 350 L300 250" stroke={theme.accent} strokeWidth="0.5" />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[11px] font-medium tracking-wider text-white/75">
        <span>{platformName || 'Digital'}</span>
        <span>{theme.label}</span>
      </div>

      <div className="relative z-10 my-auto flex flex-col items-start gap-4">
        <div className="w-16 h-16 rounded-2xl bg-black/25 border border-white/15 flex items-center justify-center backdrop-blur-xs">
          {renderArtIcon(theme.icon, theme.accent)}
        </div>
        <div className="font-display text-xl font-bold leading-tight text-white drop-shadow-sm line-clamp-3">
          {title}
        </div>
      </div>

      <div className="relative z-10 h-px w-full bg-white/15" />
    </div>
  );
}
