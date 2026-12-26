import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import {
  apartment,
  endpoints,
  flowRate,
  panel,
  type Circuit,
} from '../../packages/core/src';

type Layout = { scale: number; dx: number; dy: number; moving: boolean };
function Line({
  branch,
  dx,
  dy,
  scale,
  moving,
}: Layout & { branch: Circuit['branches'][number] }) {
  const target = endpoints[branch.room],
    x = (target.x - panel.x) * scale,
    y = (target.z - panel.z) * scale;
  const span = Math.hypot(x, y),
    rate = flowRate(branch.powerW);
  const t = useRef(new Animated.Value(0)).current;
  const duration = Math.round((2200 - rate * 1500) / 100) * 100;
  useEffect(() => {
    if (!moving || !rate) return;
    t.setValue(0);
    const loop = Animated.loop(
      Animated.timing(t, {
        toValue: 1,
        duration,
        useNativeDriver: true,
        easing: Easing.linear,
        isInteraction: false,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [t, moving, duration, rate > 0]);
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: dx + (panel.x + apartment.marginX) * scale + (x - span) / 2,
        top: dy + (panel.z + apartment.marginZ) * scale + y / 2 - 1,
        width: span,
        height: 2,
        transform: [{ rotate: Math.atan2(y, x) + 'rad' }],
        backgroundColor: rate ? '#15564e' : '#746e68',
      }}
    >
      {rate > 0 && (
        <Animated.View
          style={{
            position: 'absolute',
            top: -3,
            left: -4,
            width: 8,
            height: 8,
            borderRadius: 4,
            borderWidth: 1,
            borderColor: '#17362d',
            backgroundColor: '#caffdf',
            transform: [
              {
                translateX: t.interpolate({
                  inputRange: [0, 1],
                  outputRange: moving ? [0, span] : [span, span],
                }),
              },
            ],
          }}
        />
      )}
    </View>
  );
}

export default function PowerOverlay({
  circuit,
  ...layout
}: Layout & { circuit: Circuit }) {
  return (
    <>
      {circuit.branches.map((branch) => (
        <Line key={branch.room} {...layout} branch={branch} />
      ))}
    </>
  );
}
