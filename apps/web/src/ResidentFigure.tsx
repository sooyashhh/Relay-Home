import React, { useLayoutEffect, useRef } from 'react';
import type { ActivityReading, Household } from '@relay/core';
type Position = Household['residents'][number];

// Coordinates on this local figure are centimetres. North is up.
// Only interpolate an observed, adjacent step. Seeking and reconnection snap to the recorded position.
export function ResidentFigure({
  person,
  prior,
  posture,
  moving,
  seq,
  index,
}: {
  person: Position;
  prior?: Position;
  posture?: ActivityReading['posture'];
  moving: boolean;
  seq: number;
  index: number;
}) {
  const body = useRef<HTMLDivElement>(null);
  const last = useRef({ seq, bearing: 0 });
  const flat = posture === 'Horizontal',
    sitting = posture === 'Seated';
  const dx = person.x - (prior?.x ?? person.x),
    dz = person.z - (prior?.z ?? person.z);
  const distance = Math.hypot(dx, dz);
  useLayoutEffect(() => {
    const el = body.current!;
    const previous = last.current;
    const angle = flat
      ? -90
      : sitting
        ? 90
        : distance > 0.001
          ? (Math.atan2(dx, -dz) * 180) / Math.PI
          : 0;
    const bearing =
      previous.bearing + ((angle - previous.bearing + 540) % 360) - 180;
    const facing = el.querySelector('svg')!;
    facing.style.transform = 'rotate(' + bearing + 'deg)';
    last.current = { seq, bearing };
    if (
      !moving ||
      previous.seq !== seq - 1 ||
      !distance ||
      distance > 1.2 ||
      flat ||
      sitting ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return;
    const duration = Math.min(960, Math.round(distance * 900));
    const position = (x: number, z: number) =>
      'translate(calc(' +
      x +
      ' * var(--metre)),calc(' +
      z +
      ' * var(--metre)))';
    // The passage bends at z=4.02. Preserve the right-angle path at its corners.
    const steps = [{ transform: position(-dx, -dz) }];
    if (dx && dz && (person.z === 4.02 || prior?.z === 4.02)) {
      steps.push({
        transform: person.z === 4.02 ? position(-dx, 0) : position(0, -dz),
      });
    }
    steps.push({ transform: position(0, 0) });
    const animations = [
      el.animate(steps, { duration }),
      facing.animate(
        [
          { transform: 'rotate(' + previous.bearing + 'deg)' },
          { transform: 'rotate(' + bearing + 'deg)' },
        ],
        { duration: Math.min(240, duration), easing: 'ease-in-out' },
      ),
    ];
    el.querySelectorAll<SVGGElement>('[data-swing]').forEach((limb) => {
      const stride = Number(limb.dataset.swing);
      animations.push(
        limb.animate(
          [0, stride, 0, -stride, 0].map((y) => ({
            transform: 'translateY(' + y + 'px)',
          })),
          { duration, easing: 'ease-in-out' },
        ),
      );
    });
    return () => animations.forEach((a) => a.cancel());
  }, [moving, seq, dx, dz, distance, flat, sitting, prior?.z, person.z]);
  const shirt = index ? '#545a89' : '#136557',
    cuff = index ? '#838bbb' : '#419084';
  return (
    <div
      className="resident"
      ref={body}
      data-pose={posture ?? 'Upright'}
      style={{
        left: 'calc(var(--origin-x) + ' + person.x + ' * var(--metre))',
        top: 'calc(var(--origin-z) + ' + person.z + ' * var(--metre))',
      }}
    >
      <svg viewBox="-100 -100 200 200" aria-hidden="true">
        {[-1, 1].map((side) => (
          <g key={side} transform={'scale(' + side + ' 1)'}>
            <g data-swing={side * 18}>
              <path
                d={
                  flat
                    ? 'M7 4 L9 42 L11 78'
                    : sitting
                      ? 'M8 8 L10 -26'
                      : 'M9 6 L9 -6'
                }
                stroke="#233640"
                strokeWidth="15"
                strokeLinecap="round"
              />
              <rect
                x="3"
                y={flat ? 73 : sitting ? -36 : -13}
                width="14"
                height="19"
                rx="6"
                fill="#29302f"
                stroke="#f9f0d7"
                strokeWidth="2"
              />
            </g>
          </g>
        ))}
        <g transform={flat ? 'translate(0 -24)' : 'translate(0 0)'}>
          <rect
            x="-20"
            y={flat ? -29 : -13}
            width="40"
            height={flat ? 59 : 29}
            rx="12"
            fill={shirt}
            stroke="#fff5da"
            strokeWidth="3"
          />
          {[-1, 1].map((side) => (
            <g key={side} transform={'scale(' + side + ' 1)'}>
              <g data-swing={-side * 10}>
                <path
                  d={
                    flat
                      ? 'M18 -20 L29 6 L30 29'
                      : sitting
                        ? 'M19 2 L21 -12 L13 -19'
                        : 'M19 4 L23 -3 L22 -10'
                  }
                  fill="none"
                  stroke={cuff}
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle
                  cx={flat ? 30 : sitting ? 13 : 22}
                  cy={flat ? 30 : sitting ? -19 : -10}
                  r="5"
                  fill="#c78d64"
                />
              </g>
            </g>
          ))}
          <g transform={flat ? 'translate(0 -41)' : 'translate(0 -3)'}>
            <ellipse rx="12" ry="14" fill="#c78d64" />
            <ellipse cy="2" rx="12.5" ry="12" fill="#332924" />
            <path
              d="M-9 0 Q-7 9 3 10"
              stroke="#594438"
              strokeWidth="2.5"
              fill="none"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
