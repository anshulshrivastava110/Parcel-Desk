/**
 * Quiet animated backdrop for the sign-in panel: faint dashed delivery routes,
 * with small parcels gliding along them and a soft pulse at each drop-off.
 * Pure SVG (SMIL), so no client JS. Moving parts are hidden for users who
 * prefer reduced motion.
 */

const ROUTES = [
  { d: "M -40 640 C 160 600, 220 420, 400 430 S 640 300, 840 260", dur: 16, delay: 0, pin: 0.14 },
  { d: "M -40 170 C 140 220, 260 120, 430 160 S 650 260, 840 210", dur: 21, delay: -7, pin: 0.86 },
  { d: "M 120 840 C 180 690, 380 700, 520 590 S 700 450, 760 -40", dur: 25, delay: -15, pin: 0.16 },
];

function Parcel() {
  // 18×16 box centred on the motion point, with a tape stripe.
  return (
    <g transform="scale(1.35) translate(-9 -8)">
      <rect width="18" height="16" rx="3.5" fill="white" stroke="rgb(129 140 248)" strokeOpacity="0.55" strokeWidth="1.25" />
      <path d="M9 0 V16" stroke="rgb(129 140 248)" strokeOpacity="0.45" strokeWidth="1.25" />
    </g>
  );
}

export function DeliveryBackground() {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox="0 0 800 800"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      {ROUTES.map((r, i) => (
        <g key={i}>
          {/* Route line, dashes drifting slowly in the direction of travel */}
          <path
            id={`route-${i}`}
            d={r.d}
            fill="none"
            stroke="rgb(165 180 252)"
            strokeOpacity="0.45"
            strokeWidth="1.5"
            strokeDasharray="5 9"
            strokeLinecap="round"
          >
            <animate attributeName="stroke-dashoffset" from="0" to="-56" dur="4s" repeatCount="indefinite" />
          </path>

          <g className="motion-reduce:hidden">
            {/* Parcel travelling along the route */}
            <g opacity="0">
              <Parcel />
              <animateMotion dur={`${r.dur}s`} begin={`${r.delay}s`} repeatCount="indefinite" keyPoints="0;1" keyTimes="0;1" calcMode="linear">
                <mpath href={`#route-${i}`} />
              </animateMotion>
              <animate
                attributeName="opacity"
                values="0;0.9;0.9;0"
                keyTimes="0;0.08;0.9;1"
                dur={`${r.dur}s`}
                begin={`${r.delay}s`}
                repeatCount="indefinite"
              />
            </g>
          </g>
        </g>
      ))}

      {/* Drop-off points, pinned at a fixed spot on each route, with a soft pulse */}
      {ROUTES.map((r, i) => (
        <g key={`pin-${i}`}>
          <animateMotion dur="1ms" fill="freeze" keyPoints={`${r.pin};${r.pin}`} keyTimes="0;1" calcMode="linear">
            <mpath href={`#route-${i}`} />
          </animateMotion>
          <circle r="4" fill="rgb(129 140 248)" fillOpacity="0.6" />
          <circle r="4" fill="none" stroke="rgb(129 140 248)" strokeOpacity="0.5" className="motion-reduce:hidden">
            <animate attributeName="r" values="4;18" dur="3s" begin={`${i}s`} repeatCount="indefinite" />
            <animate attributeName="stroke-opacity" values="0.5;0" dur="3s" begin={`${i}s`} repeatCount="indefinite" />
          </circle>
        </g>
      ))}
    </svg>
  );
}
