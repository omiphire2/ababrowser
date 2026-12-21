'use client';

export default function BrandLogo({
  src = '/aba-logo.png',
  alt = 'ABA Browser',
  size = 'md',
}: {
  src?: string;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm'
      ? 'h-9 w-9 rounded-lg'
      : size === 'lg'
        ? 'h-12 w-12 rounded-2xl'
        : 'h-11 w-11 rounded-xl';

  return (
    <div
      className={`relative flex ${dims} shrink-0 items-center justify-center overflow-hidden border-2 border-[#9ec26b] bg-[#162112] shadow-[0_0_18px_rgba(158,194,107,0.35)] ring-1 ring-[#c8e09e]/45`}
    >
      <img
        src={src}
        alt={alt}
        className="h-full w-full object-cover scale-105 contrast-125 brightness-110"
      />
    </div>
  );
}
