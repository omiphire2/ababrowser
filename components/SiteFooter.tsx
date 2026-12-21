'use client';

export default function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-[#24321e] bg-[#070c06] px-4 py-6 text-center">
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center gap-2">
        <span className="chingo-cartoon-badge inline-block select-none text-2xl font-black uppercase tracking-[0.22em] text-[#4ade80] drop-shadow-[0_0_12px_rgba(74,222,128,0.45)]">
          CHINGO
        </span>
      </div>

      <style jsx>{`
        .chingo-cartoon-badge {
          display: inline-block;
          animation: chingoCartoonBounce 1.8s ease-in-out infinite;
          transform-origin: center bottom;
        }

        @keyframes chingoCartoonBounce {
          0%,
          100% {
            transform: translateY(0px) rotate(-2deg) scale(1, 1);
          }
          20% {
            transform: translateY(-7px) rotate(3deg) scale(1.06, 0.95);
          }
          45% {
            transform: translateY(1px) rotate(-3deg) scale(0.95, 1.07);
          }
          70% {
            transform: translateY(-5px) rotate(2deg) scale(1.03, 0.98);
          }
        }
      `}</style>
    </footer>
  );
}
