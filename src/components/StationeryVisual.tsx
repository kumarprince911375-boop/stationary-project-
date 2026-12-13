import React, { useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Compass,
  Gift,
  Package,
  Palette,
  PenTool,
  Printer,
} from 'lucide-react';

interface StationeryVisualProps {
  imageUrl: string;
  visualKey?: string;
  alt: string;
  className?: string;
}

function isSafeImageSrc(url: string): boolean {
  return (
    url.startsWith('/') ||
    url.startsWith('https://') ||
    url.startsWith('http://')
  );
}

const SVG_PRESETS: Record<string, { bg: string; render: () => React.ReactNode }> = {
  backpack: {
    bg: 'bg-[#EEF1F6]',
    render: () => (
      <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" fill="none" aria-hidden="true">
        <rect x="74" y="34" width="92" height="114" rx="20" fill="#1E293B" />
        <path d="M96 34 C96 20, 144 20, 144 34" stroke="#334155" strokeWidth="7" strokeLinecap="round" />
        <rect x="82" y="54" width="76" height="44" rx="10" fill="#334155" />
        <rect x="86" y="104" width="68" height="34" rx="8" fill="#0F172A" />
        <line x1="96" y1="112" x2="144" y2="112" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="112" y="76" width="16" height="8" rx="2" fill="#D97706" />
        <rect x="64" y="88" width="10" height="36" rx="4" fill="#475569" />
        <rect x="166" y="88" width="10" height="36" rx="4" fill="#475569" />
      </svg>
    ),
  },
  bottle: {
    bg: 'bg-[#EDF2F4]',
    render: () => (
      <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" fill="none" aria-hidden="true">
        {/* Insulated Steel Bottle */}
        <rect x="54" y="42" width="44" height="106" rx="12" fill="#334155" />
        <rect x="63" y="28" width="26" height="16" rx="4" fill="#0F172A" />
        <rect x="68" y="21" width="16" height="8" rx="3" fill="#64748B" />
        <rect x="54" y="64" width="44" height="8" fill="#1E40AF" />
        {/* Bento Lunch Box */}
        <rect x="114" y="88" width="84" height="58" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="114" y="88" width="84" height="18" rx="6" fill="#1E40AF" />
        <rect x="148" y="102" width="16" height="12" rx="3" fill="#D97706" />
        <line x1="126" y1="124" x2="186" y2="124" stroke="#E2E8F0" strokeWidth="2" />
      </svg>
    ),
  },
  pencilbox: {
    bg: 'bg-[#F1F3F7]',
    render: () => (
      <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" fill="none" aria-hidden="true">
        {/* Hard-shell case */}
        <rect x="44" y="58" width="124" height="68" rx="14" fill="#1E293B" />
        <rect x="52" y="66" width="108" height="52" rx="10" fill="#334155" />
        <line x1="48" y1="92" x2="164" y2="92" stroke="#94A3B8" strokeWidth="3" strokeDasharray="5 4" />
        <circle cx="156" cy="92" r="5" fill="#D97706" />
        {/* ID Card Holder */}
        <rect x="178" y="62" width="32" height="48" rx="5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="194" cy="76" r="6" fill="#1E40AF" />
        <rect x="184" y="88" width="20" height="4" rx="2" fill="#94A3B8" />
        <rect x="186" y="96" width="16" height="3" rx="1.5" fill="#CBD5E1" />
        <path d="M194 34 L194 62" stroke="#1E40AF" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  printerink: {
    bg: 'bg-[#F0F2F6]',
    render: () => (
      <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" fill="none" aria-hidden="true">
        {[
          { x: 46, color: '#0F172A', label: 'BK' },
          { x: 86, color: '#0284C7', label: 'C' },
          { x: 126, color: '#DB2777', label: 'M' },
          { x: 166, color: '#EAB308', label: 'Y' },
        ].map((b) => (
          <g key={b.label}>
            <rect x={b.x} y="56" width="30" height="84" rx="6" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
            <rect x={b.x + 7} y="40" width="16" height="16" rx="2" fill={b.color} />
            <rect x={b.x + 4} y="76" width="22" height="40" rx="3" fill={b.color} />
            <rect x={b.x + 8} y="122" width="14" height="6" rx="2" fill="#E2E8F0" />
          </g>
        ))}
      </svg>
    ),
  },
  giftbox: {
    bg: 'bg-[#F4F1EC]',
    render: () => (
      <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" fill="none" aria-hidden="true">
        <rect x="52" y="48" width="136" height="92" rx="10" fill="#1E293B" />
        <rect x="62" y="58" width="116" height="72" rx="6" fill="#F8F8FA" />
        {/* Journal inside */}
        <rect x="70" y="64" width="56" height="60" rx="4" fill="#B45309" />
        <rect x="76" y="72" width="44" height="6" rx="2" fill="#FEF3C7" />
        {/* Brass Pen inside */}
        <rect x="138" y="68" width="10" height="52" rx="4" fill="#D97706" />
        <polygon points="143,62 139,69 147,69" fill="#92400E" />
        {/* Wax seal */}
        <circle cx="163" cy="94" r="10" fill="#991B1B" />
        <circle cx="163" cy="94" r="6" stroke="#FCA5A5" strokeWidth="1.5" />
      </svg>
    ),
  },
  deskorg: {
    bg: 'bg-[#F3F2EE]',
    render: () => (
      <svg viewBox="0 0 240 180" className="w-4/5 h-4/5" fill="none" aria-hidden="true">
        <rect x="46" y="68" width="148" height="72" rx="8" fill="#D6B88D" />
        <rect x="54" y="76" width="60" height="56" rx="4" fill="#B89463" />
        <rect x="122" y="76" width="64" height="56" rx="4" fill="#B89463" />
        {/* Flashcards */}
        <rect x="60" y="54" width="48" height="36" rx="3" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        <line x1="68" y1="66" x2="100" y2="66" stroke="#1E40AF" strokeWidth="2.5" />
        <line x1="68" y1="74" x2="94" y2="74" stroke="#94A3B8" strokeWidth="2" />
        {/* Pens in organizer */}
        <rect x="134" y="42" width="8" height="44" rx="2" fill="#1E293B" />
        <rect x="148" y="36" width="8" height="50" rx="2" fill="#1E40AF" />
        <rect x="162" y="48" width="8" height="38" rx="2" fill="#059669" />
      </svg>
    ),
  },
};

export function CategoryIcon({ visualKey, className = 'w-5 h-5' }: { visualKey: string; className?: string }) {
  switch (visualKey) {
    case 'notebooks':
      return <BookOpen className={className} />;
    case 'writing':
      return <PenTool className={className} />;
    case 'geometry':
      return <Compass className={className} />;
    case 'art':
      return <Palette className={className} />;
    case 'office':
      return <Briefcase className={className} />;
    case 'backpack':
      return <Package className={className} />;
    case 'printerink':
      return <Printer className={className} />;
    default:
      return <Gift className={className} />;
  }
}

export const StationeryVisual: React.FC<StationeryVisualProps> = ({
  imageUrl,
  visualKey,
  alt,
  className = '',
}) => {
  const [hasError, setHasError] = useState(false);

  if (imageUrl.startsWith('svg:')) {
    const key = imageUrl.replace('svg:', '');
    const preset = SVG_PRESETS[key] || SVG_PRESETS[visualKey || ''] || SVG_PRESETS.giftbox;
    return (
      <div className={`w-full h-full flex items-center justify-center ${preset.bg} ${className}`}>
        {preset.render()}
      </div>
    );
  }

  if (!hasError && isSafeImageSrc(imageUrl)) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const fallbackPreset = SVG_PRESETS[visualKey || ''] || SVG_PRESETS.giftbox;
  return (
    <div className={`w-full h-full flex flex-col items-center justify-center p-4 ${fallbackPreset.bg} ${className}`}>
      {fallbackPreset.render()}
    </div>
  );
};
