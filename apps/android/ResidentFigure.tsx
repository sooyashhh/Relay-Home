import React, { memo, useLayoutEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import {
  apartment,
  rooms,
  type ActivityReading,
  type Place,
} from '../../packages/core/src';

type Props = {
  x: number;
  z: number;
  place: Place;
  priorX: number;
  priorZ: number;
  seq: number;
  index: number;
  scale: number;
  dx: number;
  dy: number;
  moving: boolean;
  posture?: ActivityReading['posture'];
};

// The body and limbs share one native animation clock per observed step.
// A discontinuity, replay or paused screen shows the exact recorded location.
function ResidentFigure({
  x,
  z,
  place,
  priorX,
  priorZ,
  seq,
  index,
  scale,
  dx,
  dy,
  moving,
  posture,
}: Props) {
  const progress = useRef(new Animated.Value(1)).current;
  const seated = posture === 'Seated',
    flat = posture === 'Horizontal';
  const vx = x - priorX,
    vz = z - priorZ,
    travel = Math.hypot(vx, vz);
  const angle = flat
    ? -90
    : seated
      ? 90
      : travel > 0.001
        ? (Math.atan2(vx, -vz) * 180) / Math.PI
        : 0;
  const prior = useRef({ seq, angle });
  const walking = moving && !seated && !flat && travel > 0.001 && travel <= 1.2;
  const from =
    angle - (((((angle - prior.current.angle) % 360) + 540) % 360) - 180);
  useLayoutEffect(() => {
    const continuous = prior.current.seq === seq - 1;
    prior.current = { seq, angle };
    if (!walking) return;
    if (!continuous) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const step = Animated.timing(progress, {
      toValue: 1,
      duration: Math.round(Math.min(960, travel * 900)),
      easing: Easing.linear,
      useNativeDriver: true,
      isInteraction: false,
    });
    step.start();
    return () => step.stop();
  }, [seq, angle, walking, travel, progress]);

  const shirt = index ? '#545a89' : '#136557',
    sleeve = index ? '#838bbb' : '#419084';
  const size = (n: number) => (scale * n) / 100;
  const rect = (
    cx: number,
    cy: number,
    w: number,
    h: number,
    color: string,
  ) => ({
    position: 'absolute' as const,
    left: size(100 + cx - w / 2),
    top: size(100 + cy - h / 2),
    width: size(w),
    height: size(h),
    borderRadius: size(Math.min(w, h) * 0.45),
    backgroundColor: color,
  });
  const corner = vx !== 0 && vz !== 0 && (z === 4.02 || priorZ === 4.02);
  function shift(delta: number, first: boolean) {
    const offset = -delta * scale;
    return progress.interpolate(
      corner
        ? {
            inputRange: [0, 0.5, 1],
            outputRange: [offset, first ? 0 : offset, 0],
          }
        : { inputRange: [0, 1], outputRange: [offset, 0] },
    );
  }
  const stride = (amount: number) =>
    walking
      ? progress.interpolate({
          inputRange: [0, 0.25, 0.5, 0.75, 1],
          outputRange: [0, size(amount), 0, -size(amount), 0],
        })
      : 0;
  return (
    <Animated.View
      accessible
      pointerEvents="none"
      accessibilityLabel={
        'Resident ' +
        (index + 1) +
        ' in ' +
        rooms.find((r) => r.id === place)?.name +
        (posture ? ' · ' + posture : '')
      }
      style={{
        position: 'absolute',
        width: 2 * scale,
        height: 2 * scale,
        left: dx + (x + apartment.marginX - 1) * scale,
        top: dy + (z + apartment.marginZ - 1) * scale,
        transform: walking
          ? [
              { translateX: shift(vx, priorZ === 4.02) },
              { translateY: shift(vz, z === 4.02) },
              {
                rotate: progress.interpolate({
                  inputRange: [0, 0.3, 1],
                  outputRange: [from + 'deg', angle + 'deg', angle + 'deg'],
                }),
              },
            ]
          : [{ rotate: angle + 'deg' }],
      }}
    >
      {[-1, 1].map((side) => (
        <Animated.View
          key={side}
          style={{
            ...rect(
              side * 9,
              flat ? 42 : seated ? -13 : 0,
              14,
              flat ? 87 : seated ? 37 : 23,
              '#24383f',
            ),
            transform: [{ translateY: stride(17 * side) }],
          }}
        >
          <View
            style={{
              position: 'absolute',
              top: flat ? size(70) : 0,
              width: size(14),
              height: size(15),
              borderColor: '#efecda',
              borderWidth: 0.65,
              borderRadius: size(5),
            }}
          />
        </Animated.View>
      ))}
      <View
        style={{
          ...rect(0, flat ? -24 : 0, 42, flat ? 60 : 32, shirt),
          borderWidth: 1,
          borderColor: '#fff5da',
        }}
      />
      {[-1, 1].map((side) => (
        <Animated.View
          key={side}
          style={{
            ...rect(
              side * (flat ? 26 : 21),
              flat ? -18 : seated ? -8 : -3,
              11,
              flat ? 54 : seated ? 25 : 18,
              sleeve,
            ),
            transform: [
              { translateY: stride(-9 * side) },
              { rotate: side * (flat ? -12 : seated ? 16 : 0) + 'deg' },
            ],
          }}
        >
          <View
            style={{
              position: 'absolute',
              top: flat ? size(46) : 0,
              width: size(10),
              height: size(10),
              borderRadius: size(5),
              backgroundColor: '#c78d64',
            }}
          />
        </Animated.View>
      ))}
      <View
        style={{
          ...rect(0, flat ? -65 : -3, 25, 27, '#382b27'),
          borderColor: '#c78d64',
          borderTopWidth: size(3),
        }}
      />
    </Animated.View>
  );
}
export default memo(ResidentFigure);
