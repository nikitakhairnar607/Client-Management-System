// Deterministic "initials avatar" — same name always gets the same color,
// so a client/user is visually recognizable across the whole app without
// needing a real photo.
const PALETTE = [
  'from-rose-500 to-pink-600',
  'from-orange-500 to-amber-600',
  'from-emerald-500 to-teal-600',
  'from-sky-500 to-blue-600',
  'from-indigo-500 to-violet-600',
  'from-fuchsia-500 to-purple-600',
  'from-teal-500 to-cyan-600',
  'from-lime-500 to-green-600',
];

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function initialsOf(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const SIZES = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
};

export default function Avatar({ name, size = 'sm', className = '' }) {
  const gradient = PALETTE[hashString(name || '?') % PALETTE.length];
  return (
    <div
      title={name}
      className={`shrink-0 rounded-full bg-gradient-to-br ${gradient} text-white font-semibold
        flex items-center justify-center shadow-sm ${SIZES[size] || SIZES.sm} ${className}`}
    >
      {initialsOf(name)}
    </div>
  );
}
