'use client';

import { useEffect, useState } from 'react';

const PRIVACY_POLICY_URL =
  'https://docs.google.com/document/d/e/2PACX-1vTDQkJrtlSMFqvK8u-dIGomMRRR9JV8-ooovsNCKU9yf4EJ1QPm430ZzEDKfq31IjTIbyVxQSJQdQEX/pub';

const LETTERS = [
  {
    char: 'C',
    role: 'run',
    anim: 'chingoRunC',
    delay: '0s',
    eyeX: 24,
    eyeY: 28,
    smile: 'M 21 38 Q 25 42 29 38',
    path: 'M 36 20 C 31 15 17 15 14 27 C 12 37 17 48 27 48 C 32 48 35 46 37 43',
  },
  {
    char: 'H',
    role: 'parachute',
    anim: 'chingoDropH',
    delay: '0.25s',
    eyeX: 25,
    eyeY: 28,
    smile: 'M 21 38 Q 25 41 29 38',
    path: 'M 15 16 L 15 48 M 35 16 L 35 48 M 15 32 L 35 32',
  },
  {
    char: 'I',
    role: 'ninja',
    anim: 'chingoNinjaI',
    delay: '0.5s',
    eyeX: 25,
    eyeY: 26,
    smile: 'M 22 37 Q 25 40 28 37',
    path: 'M 18 16 L 32 16 M 25 16 L 25 48 M 18 48 L 32 48',
  },
  {
    char: 'N',
    role: 'run',
    anim: 'chingoRunN',
    delay: '0.75s',
    eyeX: 25,
    eyeY: 27,
    smile: 'M 21 38 Q 25 41 29 38',
    path: 'M 15 48 L 15 17 L 35 48 L 35 17',
  },
  {
    char: 'G',
    role: 'ninja',
    anim: 'chingoNinjaG',
    delay: '1s',
    eyeX: 25,
    eyeY: 28,
    smile: 'M 21 38 Q 25 42 29 38',
    path: 'M 36 20 C 30 15 16 16 14 28 C 12 39 18 48 28 48 C 34 48 37 44 37 38 L 37 33 L 27 33',
  },
  {
    char: 'O',
    role: 'parachute',
    anim: 'chingoDropO',
    delay: '1.25s',
    eyeX: 25,
    eyeY: 28,
    smile: 'M 21 38 Q 25 42 29 38',
    path: 'M 25 16 C 16 16 13 23 13 32 C 13 41 16 48 25 48 C 34 48 37 41 37 32 C 37 23 34 16 25 16 Z',
  },
] as const;

export default function SiteFooter() {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="mt-10 border-t border-[#24321e] bg-[#070c06] px-4 py-6 text-center overflow-hidden">
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center gap-3">
        <div
          className="flex flex-nowrap items-end justify-center gap-0.5 sm:gap-1.5 pt-2 pb-1"
          aria-label="CHINGO"
        >
          {LETTERS.map((item, idx) => (
            <svg
              key={item.char}
              viewBox="0 0 50 76"
              className="chingo-mascot h-14 w-9 sm:h-16 sm:w-11 select-none overflow-visible"
              style={{
                animationName: item.anim,
                animationDuration: '7s',
                animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
                animationIterationCount: 'infinite',
                animationDelay: item.delay,
              }}
              role="img"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={`camo-grad-${idx}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6b8e3e" />
                  <stop offset="45%" stopColor="#4d6b32" />
                  <stop offset="75%" stopColor="#2f4420" />
                  <stop offset="100%" stopColor="#8ca858" />
                </linearGradient>
              </defs>

              {/* Parachute canopy + lines for parachute letters */}
              {item.role === 'parachute' && (
                <g
                  className="chingo-chute"
                  style={{
                    animationName: 'chuteFade',
                    animationDuration: '7s',
                    animationIterationCount: 'infinite',
                    animationDelay: item.delay,
                  }}
                >
                  <line x1="11" y1="-2" x2="18" y2="16" stroke="#b7d977" strokeWidth="0.9" strokeDasharray="2 1" />
                  <line x1="25" y1="-4" x2="25" y2="16" stroke="#b7d977" strokeWidth="0.9" strokeDasharray="2 1" />
                  <line x1="39" y1="-2" x2="32" y2="16" stroke="#b7d977" strokeWidth="0.9" strokeDasharray="2 1" />
                  <path
                    d="M 5 -1 Q 25 -16 45 -1 Q 35 -5 25 -1 Q 15 -5 5 -1 Z"
                    fill="#4d6b32"
                    stroke="#bef264"
                    strokeWidth="1.1"
                  />
                </g>
              )}

              {/* Hands & arms */}
              <g
                className="chingo-arm-l"
                style={{ animationDelay: item.delay }}
              >
                <path
                  d="M 14 33 L 5 27"
                  fill="none"
                  stroke="#6b8e3e"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="4.5" cy="26.5" r="2.2" fill="#95b359" stroke="#182612" strokeWidth="0.9" />
              </g>
              <g
                className="chingo-arm-r"
                style={{ animationDelay: item.delay }}
              >
                <path
                  d="M 36 33 L 45 27"
                  fill="none"
                  stroke="#6b8e3e"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="45.5" cy="26.5" r="2.2" fill="#95b359" stroke="#182612" strokeWidth="0.9" />
              </g>

              {/* Legs */}
              <g
                className={item.role === 'run' ? 'chingo-legs-run' : undefined}
                style={{ animationDelay: item.delay }}
              >
                <line x1="20" y1="49" x2="17" y2="65" stroke="#55663b" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="30" y1="49" x2="33" y2="65" stroke="#55663b" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="14" y1="65" x2="19" y2="65" stroke="#8ca858" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="31" y1="65" x2="36" y2="65" stroke="#8ca858" strokeWidth="2.4" strokeLinecap="round" />
              </g>

              {/* Slim skeleton alphabet letter with camo stroke */}
              <path
                d={item.path}
                fill="none"
                stroke="#131c0f"
                strokeWidth="7.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={item.path}
                fill="none"
                stroke={`url(#camo-grad-${idx})`}
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="11 2.5 5 2"
              />

              {/* Eyes */}
              <circle cx={item.eyeX - 4.2} cy={item.eyeY} r="2.8" fill="#f7fee7" stroke="#131c0f" strokeWidth="0.9" />
              <circle cx={item.eyeX + 4.2} cy={item.eyeY} r="2.8" fill="#f7fee7" stroke="#131c0f" strokeWidth="0.9" />
              <circle cx={item.eyeX - 3.8} cy={item.eyeY} r="1.3" fill="#0b140a" />
              <circle cx={item.eyeX + 4.6} cy={item.eyeY} r="1.3" fill="#0b140a" />

              {/* Mouth */}
              <path
                d={item.smile}
                fill="none"
                stroke="#f7fee7"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#9cb391]">
          <span>&copy; {year} ABA Browser. All rights reserved.</span>
          <span className="hidden text-[#2b3b24] sm:inline">&bull;</span>
          <a
            href={PRIVACY_POLICY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#dce8cb] underline-offset-4 hover:text-[#4ade80] hover:underline"
          >
            Privacy Policy
          </a>
        </div>

        <p className="max-w-2xl text-[11px] leading-relaxed text-[#718668]">
          This site uses third-party advertising services, including Google AdSense, which may use
          cookies and similar technologies to serve and personalize ads. See our Privacy Policy for
          details on data collection and your choices.
        </p>
      </div>

      <style jsx>{`
        .chingo-mascot {
          transform-origin: center bottom;
          will-change: transform, opacity;
        }

        .chingo-arm-l {
          transform-origin: 14px 33px;
          animation: armWaveL 0.65s ease-in-out infinite alternate;
        }

        .chingo-arm-r {
          transform-origin: 36px 33px;
          animation: armWaveR 0.65s ease-in-out infinite alternate;
        }

        .chingo-legs-run {
          transform-origin: 25px 49px;
          animation: legsSprint 0.28s ease-in-out infinite alternate;
        }

        @keyframes legsSprint {
          from {
            transform: rotate(-16deg);
          }
          to {
            transform: rotate(16deg);
          }
        }

        @keyframes armWaveL {
          from {
            transform: rotate(-16deg);
          }
          to {
            transform: rotate(20deg);
          }
        }

        @keyframes armWaveR {
          from {
            transform: rotate(16deg);
          }
          to {
            transform: rotate(-20deg);
          }
        }

        /* Parachute canopy fades out once landed */
        @keyframes chuteFade {
          0%,
          8% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
          26% {
            opacity: 0.9;
            transform: translate3d(0, -4px, 0);
          }
          34%,
          100% {
            opacity: 0;
            transform: translate3d(0, 8px, 0);
          }
        }

        /* Run in from left edge to slot 1 (C) */
        @keyframes chingoRunC {
          0% {
            opacity: 0;
            transform: translate3d(-240px, 0, 0) skewX(-12deg);
          }
          20% {
            opacity: 1;
            transform: translate3d(-90px, -4px, 0) skewX(-10deg);
          }
          32% {
            transform: translate3d(6px, 0, 0) skewX(6deg);
          }
          40%,
          84% {
            opacity: 1;
            transform: translate3d(0, 0, 0) skewX(0deg);
          }
          94% {
            opacity: 0.4;
            transform: translate3d(-120px, 0, 0) skewX(-10deg);
          }
          100% {
            opacity: 0;
            transform: translate3d(-240px, 0, 0) skewX(-12deg);
          }
        }

        /* Run in from left edge to slot 4 (N) */
        @keyframes chingoRunN {
          0% {
            opacity: 0;
            transform: translate3d(-340px, 0, 0) skewX(-12deg);
          }
          22% {
            opacity: 1;
            transform: translate3d(-120px, -4px, 0) skewX(-10deg);
          }
          34% {
            transform: translate3d(6px, 0, 0) skewX(6deg);
          }
          42%,
          84% {
            opacity: 1;
            transform: translate3d(0, 0, 0) skewX(0deg);
          }
          94% {
            opacity: 0.4;
            transform: translate3d(-160px, 0, 0) skewX(-10deg);
          }
          100% {
            opacity: 0;
            transform: translate3d(-340px, 0, 0) skewX(-12deg);
          }
        }

        /* Parachute drop for H */
        @keyframes chingoDropH {
          0% {
            opacity: 0;
            transform: translate3d(-25px, -85px, 0) rotate(-6deg);
          }
          14% {
            opacity: 1;
            transform: translate3d(-10px, -46px, 0) rotate(5deg);
          }
          28% {
            transform: translate3d(0, -14px, 0) rotate(-3deg);
          }
          36% {
            transform: translate3d(0, 3px, 0) scale(1.08, 0.9);
          }
          44%,
          84% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          95% {
            opacity: 0.2;
            transform: translate3d(0, -65px, 0) rotate(-5deg);
          }
          100% {
            opacity: 0;
            transform: translate3d(-25px, -85px, 0);
          }
        }

        /* Parachute drop for O */
        @keyframes chingoDropO {
          0% {
            opacity: 0;
            transform: translate3d(25px, -85px, 0) rotate(6deg);
          }
          14% {
            opacity: 1;
            transform: translate3d(10px, -46px, 0) rotate(-5deg);
          }
          28% {
            transform: translate3d(0, -14px, 0) rotate(3deg);
          }
          36% {
            transform: translate3d(0, 3px, 0) scale(1.08, 0.9);
          }
          44%,
          84% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          95% {
            opacity: 0.2;
            transform: translate3d(0, -65px, 0) rotate(5deg);
          }
          100% {
            opacity: 0;
            transform: translate3d(25px, -85px, 0);
          }
        }

        /* Ninja jump & flip for I */
        @keyframes chingoNinjaI {
          0% {
            opacity: 0;
            transform: translate3d(90px, 28px, 0) rotate(-360deg) scale(0.65);
          }
          18% {
            opacity: 1;
            transform: translate3d(24px, -38px, 0) rotate(-140deg) scale(0.95);
          }
          32% {
            transform: translate3d(0, 4px, 0) rotate(8deg) scale(1.1, 0.88);
          }
          42%,
          84% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          95% {
            opacity: 0.2;
            transform: translate3d(50px, -24px, 0) rotate(180deg) scale(0.75);
          }
          100% {
            opacity: 0;
            transform: translate3d(90px, 28px, 0) rotate(360deg) scale(0.65);
          }
        }

        /* Ninja jump & flip for G */
        @keyframes chingoNinjaG {
          0% {
            opacity: 0;
            transform: translate3d(-90px, 28px, 0) rotate(360deg) scale(0.65);
          }
          18% {
            opacity: 1;
            transform: translate3d(-24px, -38px, 0) rotate(140deg) scale(0.95);
          }
          32% {
            transform: translate3d(0, 4px, 0) rotate(-8deg) scale(1.1, 0.88);
          }
          42%,
          84% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          95% {
            opacity: 0.2;
            transform: translate3d(-50px, -24px, 0) rotate(-180deg) scale(0.75);
          }
          100% {
            opacity: 0;
            transform: translate3d(-90px, 28px, 0) rotate(-360deg) scale(0.65);
          }
        }
      `}</style>
    </footer>
  );
}
