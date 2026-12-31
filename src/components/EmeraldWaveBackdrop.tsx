export function EmeraldWaveBackdrop() {
  return (
    <div
      className="fixed inset-x-0 bottom-0 h-[320px] sm:h-[380px] pointer-events-none select-none overflow-hidden z-0 no-print"
      aria-hidden="true"
    >
      {/* Subtle rising green floor radiance */}
      <div
        className="absolute inset-x-0 bottom-0 h-[260px]"
        style={{
          background:
            "radial-gradient(ellipse 75% 65% at 50% 105%, rgba(0, 230, 118, 0.22), rgba(16, 185, 129, 0.08) 42%, rgba(2, 5, 4, 0) 76%)",
        }}
      />

      {/* Multi-layered flowing shining green wave strokes */}
      <svg
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 w-full h-full"
      >
        <defs>
          <linearGradient id="ewStrokeBright" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.1" />
            <stop offset="22%" stopColor="#00E676" stopOpacity="0.88" />
            <stop offset="50%" stopColor="#69F0AE" stopOpacity="1" />
            <stop offset="78%" stopColor="#00E676" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#047857" stopOpacity="0.12" />
          </linearGradient>

          <linearGradient id="ewStrokeMid" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#065F46" stopOpacity="0.08" />
            <stop offset="30%" stopColor="#10B981" stopOpacity="0.65" />
            <stop offset="60%" stopColor="#34D399" stopOpacity="0.78" />
            <stop offset="88%" stopColor="#00E676" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#064E3B" stopOpacity="0.05" />
          </linearGradient>

          <linearGradient id="ewStrokeSoft" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#047857" stopOpacity="0.04" />
            <stop offset="38%" stopColor="#00E676" stopOpacity="0.42" />
            <stop offset="68%" stopColor="#69F0AE" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0.06" />
          </linearGradient>

          <linearGradient id="ewFillGlow" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#00E676" stopOpacity="0.16" />
            <stop offset="55%" stopColor="#10B981" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#020504" stopOpacity="0" />
          </linearGradient>

          <filter id="ewGlow" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="ewSoftGlow" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Soft glowing emerald translucent wash under waves */}
        <path
          d="M0,255 C240,185 440,320 720,238 C1000,156 1220,285 1440,210 L1440,360 L0,360 Z"
          fill="url(#ewFillGlow)"
          className="emerald-wave-slow"
        />

        {/* Deep background wave stroke */}
        <path
          d="M-60,268 C220,192 480,318 760,242 C1040,166 1250,278 1500,204"
          fill="none"
          stroke="url(#ewStrokeSoft)"
          strokeWidth="1.4"
          className="emerald-wave-slow"
        />

        {/* Secondary crisp shimmering stroke */}
        <path
          d="M-60,292 C200,338 430,194 710,254 C990,314 1230,178 1500,246"
          fill="none"
          stroke="url(#ewStrokeMid)"
          strokeWidth="2"
          filter="url(#ewSoftGlow)"
          className="emerald-wave-mid"
        />

        {/* Primary bright shining emerald wave stroke */}
        <path
          d="M-60,308 C240,216 500,342 780,268 C1060,194 1270,318 1500,232"
          fill="none"
          stroke="url(#ewStrokeBright)"
          strokeWidth="2.4"
          filter="url(#ewGlow)"
          className="emerald-wave-fast"
        />

        {/* Ultra-fine highlight ribbon stroke */}
        <path
          d="M-60,322 C280,248 540,348 830,286 C1120,224 1290,332 1500,264"
          fill="none"
          stroke="url(#ewStrokeBright)"
          strokeWidth="1"
          opacity="0.65"
          className="emerald-wave-mid"
        />

        {/* Lower horizon accent stroke */}
        <path
          d="M-60,342 C320,292 610,356 910,312 C1170,274 1340,344 1500,306"
          fill="none"
          stroke="url(#ewStrokeSoft)"
          strokeWidth="1.2"
          className="emerald-wave-slow"
        />
      </svg>
    </div>
  );
}
