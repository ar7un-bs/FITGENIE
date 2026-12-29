import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { BrandMark } from './BrandMark';

type Anchor = React.RefObject<React.ElementRef<typeof View> | null>;
export const LaunchTarget = createContext<Anchor | null>(null);

// Keep the real destination in layout while the overlay is in flight.
export function LandingMark({ size, color }: { size: number; color: string }) {
  const target = useContext(LaunchTarget);
  return (
    <View
      ref={target}
      collapsable={false}
      style={{ width: size, height: size, opacity: target ? 0 : 1 }}
    >
      <BrandMark size={size} color={color} />
    </View>
  );
}

export function LaunchIntro({
  onFinish,
  target,
  ink,
}: {
  onFinish: () => void;
  target: Anchor;
  ink: string;
}) {
  const { width, height } = useWindowDimensions();
  const player = useVideoPlayer(require('../../assets/FitGenie-Intro.mp4'), (video) => {
    video.muted = true;
    video.loop = false;
    video.timeUpdateEventInterval = 0.08;
  });
  const progress = useRef(new Animated.Value(0)).current;
  const leaving = useRef(false);
  const reduced = useRef(false);
  const prepared = useRef(false);
  const ready = useRef(false);
  const [destination, setDestination] = useState<{ x: number; y: number; size: number } | null>(
    null,
  );
  const animation = useRef<Animated.CompositeAnimation | null>(null);

  // Measure and mount the two tinted marks while the original wordmark is still visible.
  const prepare = useCallback(() => {
    if (prepared.current) return;
    const node = target.current;
    if (!node) {
      if (leaving.current) setDestination({ x: 0, y: 0, size: 0 });
      return;
    }
    prepared.current = true;
    node.measureInWindow((left, top, w, h) => {
      if (!w || !h) {
        prepared.current = false;
        if (leaving.current) setDestination({ x: 0, y: 0, size: 0 });
        return;
      }
      setDestination({ x: left + w / 2, y: top + h / 2, size: w });
    });
  }, [target]);

  const start = useCallback(() => {
    if (animation.current) return;
    // A single unclipped curve keeps position and scale moving until the exact landing.
    animation.current = Animated.timing(progress, {
      toValue: 1,
      duration: 660,
      easing: Easing.bezier(0.38, 0, 0.24, 1),
      useNativeDriver: true,
    });
    animation.current.start(({ finished }) => {
      if (finished) onFinish();
    });
  }, [progress, onFinish]);

  useEffect(() => {
    ready.current = !!destination;
    if (destination && leaving.current) start();
  }, [destination, start]);

  const finish = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    if (reduced.current) {
      onFinish();
      return;
    }
    if (ready.current) start();
    else prepare();
  }, [prepare, start, onFinish]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      reduced.current = value;
    });
    // The last seconds of this specific clip are a still wordmark. Crossfade
    // before the decoder releases its last frame to avoid a black flash.
    const time = player.addListener('timeUpdate', ({ currentTime }) => {
      if (currentTime >= 4 && !leaving.current) prepare();
      if (currentTime >= 5.4) finish();
    });
    const end = player.addListener('playToEnd', finish);
    const status = player.addListener('statusChange', (event) => {
      if (event.status === 'error') finish();
    });
    const timeout = setTimeout(finish, 7500);
    const fallback = setTimeout(onFinish, 8900);
    if (player.status === 'error') finish();
    else player.play();
    return () => {
      clearTimeout(timeout);
      clearTimeout(fallback);
      time.remove();
      end.remove();
      status.remove();
      animation.current?.stop();
    };
  }, [player, prepare, finish, onFinish]);

  // F bounds in the 1080 x 1920 video's final frame, with contain letterboxing.
  const factor = Math.min(width / 1080, height / 1920);
  const size = 150 * factor;
  const x = width / 2 - 340.5 * factor,
    y = height / 2 - 10.5 * factor;
  const tween = (a: number, b: number, start = 0, end = 1) =>
    progress.interpolate({
      inputRange: [start, end],
      outputRange: [a, b],
      extrapolate: 'clamp',
    });
  return (
    <View pointerEvents="box-only" style={StyleSheet.absoluteFill}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: '#000', opacity: tween(1, 0, 0.18, 1) },
        ]}
      >
        <Animated.View style={{ flex: 1, opacity: tween(1, 0, 0.004, 0.032) }}>
          <VideoView
            player={player}
            surfaceType="textureView"
            nativeControls={false}
            contentFit="contain"
            pointerEvents="none"
            style={{ flex: 1 }}
          />
        </Animated.View>
      </Animated.View>
      {destination && destination.size > 0 && (
        <Animated.View
          pointerEvents="none"
          renderToHardwareTextureAndroid
          style={{
            position: 'absolute',
            opacity: tween(0, 1, 0, 0.004),
            left: x - size / 2,
            top: y - size / 2,
            transform: [
              { translateX: tween(0, destination.x - x) },
              { translateY: tween(0, destination.y - y) },
              { scale: tween(1, destination.size / size) },
            ],
          }}
        >
          <BrandMark size={size} color="#FFFFFF" />
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: tween(0, 1, 0.68, 1) }]}>
            <BrandMark size={size} color={ink} />
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}
