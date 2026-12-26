import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { apartment } from '../../packages/core/src';

// Anchor both layers to the two hobs in the shared apartment, in metres.
function HobEffect({
  dx,
  dy,
  scale,
  fire,
  moving,
}: {
  dx: number;
  dy: number;
  scale: number;
  fire: boolean;
  moving: boolean;
}) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!moving) return;
    progress.setValue(0);
    const loop = Animated.loop(
      Animated.timing(progress, {
        duration: 2400,
        toValue: 1,
        useNativeDriver: true,
        easing: Easing.linear,
        isInteraction: false,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [moving, progress]);
  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityLabel={
        fire ? 'Simulated kitchen fire' : 'Simulated kitchen smoke'
      }
      style={{
        position: 'absolute',
        left: dx + (6.87 + apartment.marginX) * scale,
        top: dy + (6.76 + apartment.marginZ) * scale,
      }}
    >
      {[0, 1, 2].map((i) => {
        const at = (n: number) => ((n + i * 2) % 6) / 6;
        const values = Array.from({ length: 7 }, (_, n) => at(n));
        const phase = (fn: (t: number) => number) =>
          moving
            ? progress.interpolate({
                inputRange: values.map((_, n) => n / 6),
                outputRange: values.map(fn),
              })
            : fn((i + 1) / 5);
        const size = 0.76 * scale;
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              width: size,
              height: size,
              left: -size / 2,
              top: -size / 2,
              backgroundColor: '#62686a',
              borderRadius: size,
              opacity: phase((t) => 0.67 * Math.sin(t * Math.PI)),
              transform: [
                { translateY: phase((t) => -1.35 * scale * t) },
                { translateX: phase((t) => 0.29 * scale * Math.sin(t * 4)) },
                { scale: phase((t) => 0.6 + t) },
              ],
            }}
          />
        );
      })}
      {fire && (
        <Animated.View
          style={{
            position: 'absolute',
            width: scale * 0.36,
            height: scale * 0.36,
            left: -scale * 0.18,
            top: -scale * 0.34,
            backgroundColor: '#ffd85c',
            borderWidth: scale * 0.085,
            borderColor: '#eb652f',
            borderRadius: scale * 0.21,
            borderTopRightRadius: 0,
            transform: [
              { rotate: '-45deg' },
              {
                scale: moving
                  ? progress.interpolate({
                      inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1],
                      outputRange: [1, 1.16, 0.92, 1.12, 0.94, 1],
                    })
                  : 1,
              },
            ],
          }}
        />
      )}
    </View>
  );
}
export default memo(HobEffect);
