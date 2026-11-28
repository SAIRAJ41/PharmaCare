// Inline SVG icons (stroke style, like the reference site)
const S = ({ children, size = 22, ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" {...p}>{children}</svg>
);

export const Icon = {
  user: (p) => <S {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></S>,
  cart: (p) => <S {...p}><path d="M3 4h2l2.4 11h10.2L20 7H6.2" /><circle cx="9" cy="19.5" r="1.3" /><circle cx="17" cy="19.5" r="1.3" /></S>,
  bag: (p) => <S {...p}><path d="M5 8h14l-1 13H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></S>,
  search: (p) => <S {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></S>,
  down: (p) => <S size={16} {...p}><path d="m6 9 6 6 6-6" /></S>,
  right: (p) => <S size={16} {...p}><path d="m9 6 6 6-6 6" /></S>,
  pill: (p) => <S {...p}><rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)" /><path d="m9.5 8.4 5 7.2" /></S>,
  box: (p) => <S {...p}><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" /><path d="M3 7.5 12 12l9-4.5M12 12v9" /></S>,
  truck: (p) => <S {...p}><path d="M2 6h11v10H2zM13 9h5l3 3v4h-8" /><circle cx="6" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></S>,
  users: (p) => <S {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .7 3.2 2.3 3.8 5" /></S>,
  rx: (p) => <S {...p}><path d="M6 3h12v18H6z" /><path d="M9 7h3.5a2 2 0 0 1 0 4H9V7zm0 4v5m3-5 4 5m0-5-4 5" /></S>,
  receipt: (p) => <S {...p}><path d="M5 3h14v18l-2.5-1.5L14 21l-2-1.5L10 21l-2.5-1.5L5 21z" /><path d="M9 8h6M9 12h6M9 16h3" /></S>,
  chart: (p) => <S {...p}><path d="M4 20V4M4 20h16" /><path d="M8 16v-5M12 16V8M16 16v-7" /></S>,
  grid: (p) => <S {...p}><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></S>,
  plus: (p) => <S size={16} strokeWidth="2.2" {...p}><path d="M12 5v14M5 12h14" /></S>,
  edit: (p) => <S size={15} {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /></S>,
  trash: (p) => <S size={15} {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></S>,
  eye: (p) => <S size={15} {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></S>,
  alert: (p) => <S {...p}><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17h.01" /></S>,
  clock: (p) => <S {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></S>,
  rupee: (p) => <S {...p}><path d="M6 4h12M6 8.5h12M6 4c7 0 7 9 0 9l8 7" /></S>,
  shield: (p) => <S {...p}><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></S>,
  upload: (p) => <S {...p}><path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" /></S>,
  store: (p) => <S {...p}><path d="M3 9 5 4h14l2 5M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 13v7h14v-7" /></S>,
  logout: (p) => <S size={18} {...p}><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></S>,
};

// Simple illustrated tile per category (original artwork, not the reference site's)
const CAT_ART = {
  'Fever & Pain': ['#ffe3dc', '#ef5b4c'],
  Antibiotics: ['#e3eefc', '#3b78d8'],
  Gastro: ['#fff2d6', '#e0a000'],
  Allergy: ['#efe5fb', '#8a54d6'],
  Diabetes: ['#e2f4ea', '#1a9e5a'],
  Cardiac: ['#fde4ea', '#d6365d'],
  Vitamins: ['#fff0d9', '#f08c00'],
  'Cough & Cold': ['#e0f3f7', '#1592a8'],
  'First Aid': ['#e7f5f3', '#10847e'],
};
export function CategoryArt({ category, size = 64 }) {
  const [bg, fg] = CAT_ART[category] || ['#e7f5f3', '#10847e'];
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <circle cx="32" cy="34" r="26" fill={bg} />
      <rect x="20" y="14" width="24" height="8" rx="3" fill={fg} opacity="0.85" />
      <rect x="17" y="21" width="30" height="32" rx="7" fill="#fff" stroke={fg} strokeWidth="2.5" />
      <rect x="22" y="31" width="20" height="12" rx="3" fill={bg} />
      <path d="M32 33v8M28 37h8" stroke={fg} strokeWidth="2.6" strokeLinecap="round" />
      <g transform="rotate(-35 50 46)"><rect x="41" y="42" width="18" height="8" rx="4" fill={fg} /><rect x="50" y="42" width="9" height="8" rx="4" fill="#fff" stroke={fg} strokeWidth="1.5" /></g>
    </svg>
  );
}

export function Logo({ admin }) {
  return (
    <div className="logo">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden>
        <rect x="2" y="2" width="30" height="30" rx="9" fill="none" stroke="#10847e" strokeWidth="3" />
        <path d="M14 9h6v5h5v6h-5v5h-6v-5H9v-6h5z" fill="#10847e" />
      </svg>
      <div className="logo-text">
        <span className="logo-tag">{admin ? 'Pharmacist console' : 'Care made simple'}</span>
        <span className="logo-name">PharmaCare</span>
      </div>
    </div>
  );
}
