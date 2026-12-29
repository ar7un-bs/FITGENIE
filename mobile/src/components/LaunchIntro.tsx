import React, { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';

export function LaunchIntro({ onFinish }: { onFinish: () => void }) {
  const player = useVideoPlayer(require('../../assets/FitGenie-Intro.mp4'), video => {
    video.muted = true;
    video.loop = false;
  });
  useEffect(() => {
    const end = player.addListener('playToEnd', onFinish);
    const status = player.addListener('statusChange', event => {
      if (event.status === 'error') onFinish();
    });
    // Never hold the login screen hostage to a stalled decoder.
    const timeout = setTimeout(onFinish, 7500);
    if (player.status === 'error') onFinish();
    else player.play();
    return () => {
      clearTimeout(timeout);
      end.remove();
      status.remove();
    };
  }, [player, onFinish]);

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Skip FitGenie intro"
      onPress={onFinish} style={[StyleSheet.absoluteFill, { backgroundColor: 'black' }]}>
      <VideoView player={player} nativeControls={false} contentFit="contain"
        pointerEvents="none" style={{ flex: 1 }} />
    </Pressable>
  );
}
