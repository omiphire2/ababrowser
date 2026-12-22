'use client';

import { useEffect, useState } from 'react';

const PRIVACY_POLICY_URL =
  'https://docs.google.com/document/d/e/2PACX-1vTDQkJrtlSMFqvK8u-dIGomMRRR9JV8-ooovsNCKU9yf4EJ1QPm430ZzEDKfq31IjTIbyVxQSJQdQEX/pub';

const LETTERS = [
  {
    char: 'C',
    anim: 'camoJump',
    delay: '0s',
    eyeX: 24,
    eyeY: 24,
    smile: 'M 21 34 Q 25 38 29 34',
    path: 'M 36 16 C 31 11 17 11 14 23 C 12 33 17 44 27 44 C 32 44 35 42 37 39',
  },
  {
    char: 'H',
    anim: 'camoDive',
    delay: '0.18s',
    eyeX: 25,
    eyeY: 24,
    smile: 'M 21 34 Q 25 37 29 34',
    path: 'M 15 12 L 15 44 M 35 12 L 35 44 M 15 28 L 35 28',
  },
  {
    char: 'I',
    anim: 'camoFlip',
    delay: '0.36s',
    eyeX: 25,
    eyeY: 22,
    smile: 'M 22 33 Q 25 36 28 33',
    path: 'M 18 12 L 32 12 M 25 12 L 25 44 M 18 44 L 32 44',
  },
  {
    char: 'N',
    anim: 'camoJump',
    delay: '0.54s',
    eyeX: 25,
    eyeY: 23,
    smile: 'M 21 34 Q 25 37 29 34',
    path: 'M 15 44 L 15 13 L 35 44 L 35 13',
  },
  {
    char: 'G',
    anim: 'camoDive',
    delay: '0.72s',
    eyeX: 25,
    eyeY: 24,
    smile: 'M 21 34 Q 25 38 29 34',
    path: 'M 36 16 C 30 11 16 12 14 24 C 12 35 18 44 28 44 C 34 44 37 40 37 34 L 37 29 L 27 29',
  },
  {
    char: 'O',
    anim: 'camoFlip',
    delay: '0.9s',
    eyeX: 25,
    eyeY: 24,
    smile: 'M 21 34 Q 25 38 29 34',
    path: 'M 25 12 C 16 12 13 19 13 28 C 13 37 16 44 25 44 C 34 44 37 37 37 28 C 37 19 34 12 25 12 Z',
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
              viewBox="0 0 50 68"
              className="chingo-mascot h-12 w-8 sm:h-14 sm:w-10 select-none"
              style={{
                animationName: item.anim,
                animationDuration: '5.5s',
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

              {/* Hands & arms */}
              <g className="chingo-arm-l">
                <path
                  d="M 14 29 L 5 23"
                  fill="none"
                  stroke="#6b8e3e"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="4.5" cy="22.5" r="2.2" fill="#95b359" stroke="#182612" strokeWidth="0.9" />
              </g>
              <g className="chingo-arm-r">
                <path
                  d="M 36 29 L 45 23"
                  fill="none"
                  stroke="#6b8e3e"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="45.5" cy="22.5" r="2.2" fill="#95b359" stroke="#182612" strokeWidth="0.9" />
              </g>

              {/* Legs */}
              <line x1="20" y1="45" x2="17" y2="61" stroke="#55663b" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="30" y1="45" x2="33" y2="61" stroke="#55663b" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="14" y1="61" x2="19" y2="61" stroke="#8ca858" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="31" y1="61" x2="36" y2="61" stroke="#8ca858" strokeWidth="2.4" strokeLinecap="round" />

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
          transform-origin: 14px 29px;
          animation: armWaveL 1.1s ease-in-out infinite alternate;
        }

        .chingo-arm-r {
          transform-origin: 36px 29px;
          animation: armWaveR 1.1s ease-in-out infinite alternate;
        }

        @keyframes armWaveL {
          from {
            transform: rotate(-12deg);
          }
          to {
            transform: rotate(16deg);
          }
        }

        @keyframes armWaveR {
          from {
            transform: rotate(12deg);
          }
          to {
            transform: rotate(-16deg);
          }
        }

        @keyframes camoJump {
          0% {
            opacity: 0.25;
            transform: translate3d(-24px, 16px, 0) scale(0.75);
          }
          14% {
            opacity: 1;
            transform: translate3d(-8px, -14px, 0) scale(0.96, 1.08);
          }
          24% {
            transform: translate3d(0, 2px, 0) scale(1.08, 0.92);
          }
          32% {
            transform: translate3d(0, -4px, 0) scale(0.99, 1.02);
          }
          40%,
          80% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1, 1);
          }
          88% {
            transform: translate3d(0, -6px, 0) scale(1.02);
          }
          100% {
            opacity: 0.25;
            transform: translate3d(18px, 12px, 0) scale(0.8);
          }
        }

        @keyframes camoDive {
          0% {
            opacity: 0.25;
            transform: translate3d(0, -30px, 0) rotate(-12deg) scale(0.8);
          }
          16% {
            opacity: 1;
            transform: translate3d(0, 4px, 0) rotate(5deg) scale(1.09, 0.9);
          }
          26% {
            transform: translate3d(0, -6px, 0) rotate(-2deg) scale(0.96, 1.04);
          }
          36%,
          80% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          88% {
            opacity: 1;
            transform: translate3d(0, 3px, 0) scale(0.97);
          }
          100% {
            opacity: 0.25;
            transform: translate3d(0, -26px, 0) rotate(8deg) scale(0.8);
          }
        }

        @keyframes camoFlip {
          0% {
            opacity: 0.25;
            transform: translate3d(16px, -10px, 0) rotate(-360deg) scale(0.75);
          }
          22% {
            opacity: 1;
            transform: translate3d(0, 2px, 0) rotate(8deg) scale(1.05, 0.95);
          }
          34%,
          80% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          90% {
            opacity: 1;
            transform: translate3d(0, -5px, 0) rotate(180deg) scale(0.92);
          }
          100% {
            opacity: 0.25;
            transform: translate3d(-14px, -10px, 0) rotate(360deg) scale(0.75);
          }
        }
      `}</style>
    </footer>
  );
}
