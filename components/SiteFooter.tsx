'use client';

import { useEffect, useState } from 'react';

const PRIVACY_POLICY_URL =
  'https://docs.google.com/document/d/e/2PACX-1vTDQkJrtlSMFqvK8u-dIGomMRRR9JV8-ooovsNCKU9yf4EJ1QPm430ZzEDKfq31IjTIbyVxQSJQdQEX/pub';

const LETTERS = [
  { char: 'C', anim: 'camoJump', delay: '0s', eyeY: 25, smile: 'M 21 35 Q 25 40 29 35' },
  { char: 'H', anim: 'camoDive', delay: '0.18s', eyeY: 22, smile: 'M 20 33 Q 25 38 30 33' },
  { char: 'I', anim: 'camoFlip', delay: '0.36s', eyeY: 21, smile: 'M 21 32 Q 25 36 29 32' },
  { char: 'N', anim: 'camoJump', delay: '0.54s', eyeY: 22, smile: 'M 20 33 Q 25 39 30 33' },
  { char: 'G', anim: 'camoDive', delay: '0.72s', eyeY: 24, smile: 'M 21 34 Q 25 39 29 34' },
  { char: 'O', anim: 'camoFlip', delay: '0.9s', eyeY: 23, smile: 'M 20 33 Q 25 38 30 33' },
] as const;

export default function SiteFooter() {
  const [year, setYear] = useState(2026);

  useEffect(() => {
    setYear(new Date().getFullYear());
  }, []);

  return (
    <footer className="mt-12 border-t border-[#24321e] bg-[#070c06] px-4 py-7 text-center overflow-hidden">
      <div className="mx-auto flex max-w-4xl flex-col items-center justify-center gap-4">
        <div
          className="flex flex-nowrap items-end justify-center gap-0.5 sm:gap-1.5 pt-3 pb-1"
          aria-label="CHINGO"
        >
          {LETTERS.map((item, idx) => (
            <svg
              key={item.char}
              viewBox="0 0 50 74"
              className="chingo-mascot h-14 w-9 sm:h-20 sm:w-14 select-none drop-shadow-[0_4px_10px_rgba(30,61,26,0.55)]"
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
                {/* Rugged woodland military camo tile */}
                <pattern
                  id={`camo-${idx}`}
                  width="28"
                  height="28"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="28" height="28" fill="#3a4a2b" />
                  <path
                    d="M-3 6 Q5 1 12 7 T26 5 L31 14 Q21 19 13 13 T-3 16 Z"
                    fill="#232f1b"
                  />
                  <path
                    d="M6 18 Q13 13 21 18 T30 23 L25 31 Q15 29 8 27 Z"
                    fill="#55663b"
                  />
                  <ellipse cx="7" cy="24" rx="5.5" ry="3" fill="#171f12" />
                  <ellipse cx="22" cy="9" rx="4.5" ry="2.6" fill="#6f784c" />
                  <circle cx="15" cy="22" r="2.2" fill="#463f28" />
                </pattern>

                {/* Subtle torn/distressed edge mask for the letter body */}
                <mask id={`tear-${idx}`}>
                  <rect x="0" y="0" width="50" height="74" fill="black" />
                  <text
                    x="25"
                    y="45"
                    textAnchor="middle"
                    fontSize="41"
                    fontWeight="900"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fill="white"
                  >
                    {item.char}
                  </text>
                  {/* Jagged rips / notches along the fabric */}
                  <polygon points="9,16 14,19 10,22" fill="black" />
                  <polygon points="39,27 34,30 40,33" fill="black" />
                  <polygon points="15,43 18,39 21,45" fill="black" />
                  <polygon points="33,42 36,38 38,44" fill="black" />
                </mask>
              </defs>

              {/* Left & Right Camo Ears */}
              <circle cx="8" cy="24" r="4.5" fill="#3a4a2b" stroke="#162012" strokeWidth="1.6" />
              <circle cx="42" cy="24" r="4.5" fill="#3a4a2b" stroke="#162012" strokeWidth="1.6" />
              <circle cx="8" cy="24" r="1.9" fill="#6f784c" />
              <circle cx="42" cy="24" r="1.9" fill="#6f784c" />

              {/* Left Torn Sleeve + Hand */}
              <g className="chingo-arm-l">
                <path
                  d="M 10 34 Q 3 30 4 22"
                  fill="none"
                  stroke="#162012"
                  strokeWidth="5"
                  strokeLinecap="butt"
                />
                <path
                  d="M 10 34 Q 3 30 4 22"
                  fill="none"
                  stroke="#3a4a2b"
                  strokeWidth="2.8"
                  strokeDasharray="5 1.5 3 1"
                />
                <circle cx="4" cy="21" r="3" fill="#55663b" stroke="#162012" strokeWidth="1.3" />
              </g>

              {/* Right Torn Sleeve + Hand */}
              <g className="chingo-arm-r">
                <path
                  d="M 40 34 Q 47 30 46 22"
                  fill="none"
                  stroke="#162012"
                  strokeWidth="5"
                  strokeLinecap="butt"
                />
                <path
                  d="M 40 34 Q 47 30 46 22"
                  fill="none"
                  stroke="#3a4a2b"
                  strokeWidth="2.8"
                  strokeDasharray="5 1.5 3 1"
                />
                <circle cx="46" cy="21" r="3" fill="#55663b" stroke="#162012" strokeWidth="1.3" />
              </g>

              {/* Legs & Frayed Combat Boots */}
              <line x1="19" y1="48" x2="17" y2="62" stroke="#162012" strokeWidth="5.2" />
              <line x1="19" y1="48" x2="17" y2="62" stroke="#232f1b" strokeWidth="2.8" strokeDasharray="6 1.5 4 1" />
              <line x1="31" y1="48" x2="33" y2="62" stroke="#162012" strokeWidth="5.2" />
              <line x1="31" y1="48" x2="33" y2="62" stroke="#232f1b" strokeWidth="2.8" strokeDasharray="6 1.5 4 1" />
              <path
                d="M 10 60 L 21 60 L 22 66 L 11 66 Z"
                fill="#182014"
                stroke="#0b1009"
                strokeWidth="1.2"
              />
              <path
                d="M 29 60 L 40 60 L 39 66 L 28 66 Z"
                fill="#182014"
                stroke="#0b1009"
                strokeWidth="1.2"
              />

              {/* Torn Military Camo Letter Body */}
              <g mask={`url(#tear-${idx})`}>
                <rect x="0" y="6" width="50" height="48" fill={`url(#camo-${idx})`} />
              </g>
              <text
                x="25"
                y="45"
                textAnchor="middle"
                fontSize="41"
                fontWeight="900"
                fontFamily="system-ui, -apple-system, sans-serif"
                fill="none"
                stroke="#7d8a56"
                strokeWidth="1.1"
                strokeDasharray="7 2 3 2"
                opacity="0.7"
              >
                {item.char}
              </text>

              {/* Eyes */}
              <circle cx="20" cy={item.eyeY} r="3.4" fill="#f3f4e6" stroke="#162012" strokeWidth="1.1" />
              <circle cx="30" cy={item.eyeY} r="3.4" fill="#f3f4e6" stroke="#162012" strokeWidth="1.1" />
              <circle cx="20.6" cy={item.eyeY} r="1.6" fill="#0d140b" />
              <circle cx="30.6" cy={item.eyeY} r="1.6" fill="#0d140b" />
              <circle cx="21.2" cy={item.eyeY - 0.7} r="0.6" fill="#ffffff" />
              <circle cx="31.2" cy={item.eyeY - 0.7} r="0.6" fill="#ffffff" />

              {/* Mouth */}
              <path
                d={item.smile}
                fill="none"
                stroke="#f3f4e6"
                strokeWidth="1.8"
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
          transform-origin: 10px 34px;
          animation: armWaveL 1.1s ease-in-out infinite alternate;
        }

        .chingo-arm-r {
          transform-origin: 40px 34px;
          animation: armWaveR 1.1s ease-in-out infinite alternate;
        }

        @keyframes armWaveL {
          from {
            transform: rotate(-10deg);
          }
          to {
            transform: rotate(16deg);
          }
        }

        @keyframes armWaveR {
          from {
            transform: rotate(10deg);
          }
          to {
            transform: rotate(-16deg);
          }
        }

        @keyframes camoJump {
          0% {
            opacity: 0;
            transform: translate3d(-45px, 28px, 0) scale(0.5);
          }
          14% {
            opacity: 1;
            transform: translate3d(-12px, -22px, 0) scale(0.95, 1.12);
          }
          24% {
            transform: translate3d(0, 2px, 0) scale(1.12, 0.88);
          }
          32% {
            transform: translate3d(0, -6px, 0) scale(0.98, 1.04);
          }
          40%,
          78% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1, 1);
          }
          86% {
            transform: translate3d(0, -10px, 0) scale(1.04);
          }
          100% {
            opacity: 0;
            transform: translate3d(35px, 22px, 0) scale(0.6);
          }
        }

        @keyframes camoDive {
          0% {
            opacity: 0;
            transform: translate3d(0, -56px, 0) rotate(-18deg) scale(0.65);
          }
          16% {
            opacity: 1;
            transform: translate3d(0, 6px, 0) rotate(8deg) scale(1.15, 0.82);
          }
          26% {
            transform: translate3d(0, -10px, 0) rotate(-4deg) scale(0.94, 1.08);
          }
          36%,
          78% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          88% {
            opacity: 1;
            transform: translate3d(0, 4px, 0) scale(0.95);
          }
          100% {
            opacity: 0;
            transform: translate3d(0, -48px, 0) rotate(14deg) scale(0.65);
          }
        }

        @keyframes camoFlip {
          0% {
            opacity: 0;
            transform: translate3d(28px, -18px, 0) rotate(-360deg) scale(0.45);
          }
          22% {
            opacity: 1;
            transform: translate3d(0, 2px, 0) rotate(12deg) scale(1.08, 0.92);
          }
          34%,
          78% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          90% {
            opacity: 1;
            transform: translate3d(0, -8px, 0) rotate(180deg) scale(0.85);
          }
          100% {
            opacity: 0;
            transform: translate3d(-24px, -18px, 0) rotate(360deg) scale(0.45);
          }
        }
      `}</style>
    </footer>
  );
}
