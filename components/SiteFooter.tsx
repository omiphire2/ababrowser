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
          className="flex flex-nowrap items-end justify-center gap-1 sm:gap-2 pt-3 pb-1 rounded-2xl bg-[#0e190b]/80 px-2.5 py-2 ring-1 ring-[#3f622a]/50"
          aria-label="CHINGO"
        >
          {LETTERS.map((item, idx) => (
            <svg
              key={item.char}
              viewBox="0 0 50 74"
              className="chingo-mascot h-16 w-11 sm:h-20 sm:w-14 select-none drop-shadow-[0_4px_12px_rgba(132,204,22,0.32)]"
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
                {/* Higher-contrast woodland camo tile so C, G, and inner counters read clearly */}
                <pattern
                  id={`camo-${idx}`}
                  width="26"
                  height="26"
                  patternUnits="userSpaceOnUse"
                >
                  <rect width="26" height="26" fill="#4d6b32" />
                  <path
                    d="M-3 5 Q5 1 12 7 T25 5 L29 13 Q20 18 12 12 T-3 15 Z"
                    fill="#2f4420"
                  />
                  <path
                    d="M5 17 Q12 12 20 17 T29 22 L24 29 Q14 27 7 25 Z"
                    fill="#6b8e3e"
                  />
                  <ellipse cx="7" cy="22" rx="4.5" ry="2.5" fill="#1e2d15" />
                  <ellipse cx="20" cy="8" rx="4" ry="2.2" fill="#95b359" />
                </pattern>

                {/* Light edge-only tear mask so C and G strokes stay intact */}
                <mask id={`tear-${idx}`}>
                  <rect x="0" y="0" width="50" height="74" fill="black" />
                  <text
                    x="25"
                    y="45"
                    textAnchor="middle"
                    fontSize="42"
                    fontWeight="900"
                    fontFamily="system-ui, -apple-system, sans-serif"
                    fill="white"
                  >
                    {item.char}
                  </text>
                  <polygon points="8,15 12,17 9,19" fill="black" />
                  <polygon points="41,38 37,40 41,42" fill="black" />
                </mask>
              </defs>

              {/* Left & Right Camo Ears */}
              <circle cx="8" cy="24" r="4.6" fill="#4d6b32" stroke="#a3e635" strokeWidth="1.2" />
              <circle cx="42" cy="24" r="4.6" fill="#4d6b32" stroke="#a3e635" strokeWidth="1.2" />
              <circle cx="8" cy="24" r="1.9" fill="#b7d977" />
              <circle cx="42" cy="24" r="1.9" fill="#b7d977" />

              {/* Left Torn Sleeve + Hand */}
              <g className="chingo-arm-l">
                <path
                  d="M 10 34 Q 3 30 4 22"
                  fill="none"
                  stroke="#182612"
                  strokeWidth="5.2"
                  strokeLinecap="butt"
                />
                <path
                  d="M 10 34 Q 3 30 4 22"
                  fill="none"
                  stroke="#6b8e3e"
                  strokeWidth="3"
                  strokeDasharray="5 1.5 3 1"
                />
                <circle cx="4" cy="21" r="3.1" fill="#8ca858" stroke="#182612" strokeWidth="1.3" />
              </g>

              {/* Right Torn Sleeve + Hand */}
              <g className="chingo-arm-r">
                <path
                  d="M 40 34 Q 47 30 46 22"
                  fill="none"
                  stroke="#182612"
                  strokeWidth="5.2"
                  strokeLinecap="butt"
                />
                <path
                  d="M 40 34 Q 47 30 46 22"
                  fill="none"
                  stroke="#6b8e3e"
                  strokeWidth="3"
                  strokeDasharray="5 1.5 3 1"
                />
                <circle cx="46" cy="21" r="3.1" fill="#8ca858" stroke="#182612" strokeWidth="1.3" />
              </g>

              {/* Legs & Frayed Combat Boots */}
              <line x1="19" y1="48" x2="17" y2="62" stroke="#182612" strokeWidth="5.4" />
              <line x1="19" y1="48" x2="17" y2="62" stroke="#4d6b32" strokeWidth="3" strokeDasharray="6 1.5 4 1" />
              <line x1="31" y1="48" x2="33" y2="62" stroke="#182612" strokeWidth="5.4" />
              <line x1="31" y1="48" x2="33" y2="62" stroke="#4d6b32" strokeWidth="3" strokeDasharray="6 1.5 4 1" />
              <path
                d="M 10 60 L 21 60 L 22 66 L 11 66 Z"
                fill="#2b3d1e"
                stroke="#a3e635"
                strokeWidth="0.9"
              />
              <path
                d="M 29 60 L 40 60 L 39 66 L 28 66 Z"
                fill="#2b3d1e"
                stroke="#a3e635"
                strokeWidth="0.9"
              />

              {/* Crisp outline backing so C and G never disappear into the dark bg */}
              <text
                x="25"
                y="45"
                textAnchor="middle"
                fontSize="42"
                fontWeight="900"
                fontFamily="system-ui, -apple-system, sans-serif"
                fill="#1b2b14"
                stroke="#bef264"
                strokeWidth="2.4"
                strokeLinejoin="round"
              >
                {item.char}
              </text>

              {/* Torn Military Camo Letter Body */}
              <g mask={`url(#tear-${idx})`}>
                <rect x="0" y="6" width="50" height="48" fill={`url(#camo-${idx})`} />
              </g>

              {/* Eyes */}
              <circle cx="20" cy={item.eyeY} r="3.5" fill="#f7fee7" stroke="#162012" strokeWidth="1.2" />
              <circle cx="30" cy={item.eyeY} r="3.5" fill="#f7fee7" stroke="#162012" strokeWidth="1.2" />
              <circle cx="20.6" cy={item.eyeY} r="1.7" fill="#0b140a" />
              <circle cx="30.6" cy={item.eyeY} r="1.7" fill="#0b140a" />
              <circle cx="21.2" cy={item.eyeY - 0.7} r="0.65" fill="#ffffff" />
              <circle cx="31.2" cy={item.eyeY - 0.7} r="0.65" fill="#ffffff" />

              {/* Mouth */}
              <path
                d={item.smile}
                fill="none"
                stroke="#f7fee7"
                strokeWidth="2"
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
            opacity: 0.25;
            transform: translate3d(-32px, 22px, 0) scale(0.65);
          }
          14% {
            opacity: 1;
            transform: translate3d(-10px, -18px, 0) scale(0.96, 1.1);
          }
          24% {
            transform: translate3d(0, 2px, 0) scale(1.1, 0.9);
          }
          32% {
            transform: translate3d(0, -5px, 0) scale(0.99, 1.03);
          }
          40%,
          80% {
            opacity: 1;
            transform: translate3d(0, 0, 0) scale(1, 1);
          }
          88% {
            transform: translate3d(0, -8px, 0) scale(1.03);
          }
          100% {
            opacity: 0.25;
            transform: translate3d(24px, 16px, 0) scale(0.75);
          }
        }

        @keyframes camoDive {
          0% {
            opacity: 0.25;
            transform: translate3d(0, -40px, 0) rotate(-14deg) scale(0.75);
          }
          16% {
            opacity: 1;
            transform: translate3d(0, 5px, 0) rotate(6deg) scale(1.12, 0.86);
          }
          26% {
            transform: translate3d(0, -8px, 0) rotate(-3deg) scale(0.95, 1.06);
          }
          36%,
          80% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          88% {
            opacity: 1;
            transform: translate3d(0, 4px, 0) scale(0.96);
          }
          100% {
            opacity: 0.25;
            transform: translate3d(0, -34px, 0) rotate(10deg) scale(0.75);
          }
        }

        @keyframes camoFlip {
          0% {
            opacity: 0.25;
            transform: translate3d(20px, -14px, 0) rotate(-360deg) scale(0.65);
          }
          22% {
            opacity: 1;
            transform: translate3d(0, 2px, 0) rotate(10deg) scale(1.06, 0.94);
          }
          34%,
          80% {
            opacity: 1;
            transform: translate3d(0, 0, 0) rotate(0deg) scale(1, 1);
          }
          90% {
            opacity: 1;
            transform: translate3d(0, -6px, 0) rotate(180deg) scale(0.9);
          }
          100% {
            opacity: 0.25;
            transform: translate3d(-18px, -14px, 0) rotate(360deg) scale(0.65);
          }
        }
      `}</style>
    </footer>
  );
}
