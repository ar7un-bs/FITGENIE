import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { DARK_THEME, LIGHT_THEME } from '../theme/colors';
import { useAppContext } from '../context/AppContext';

export function AnimatedThemeBackground({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme, themeAnim } = useAppContext();

  const lightOpacity = themeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: lightOpacity }]}
      >
        <LinearGradient
          start={{x:0,y:0}} end={{x:1,y:0.8}}
          colors={[
            LIGHT_THEME.bgGradientTop,
            LIGHT_THEME.bg,
            LIGHT_THEME.bgGradientBottom,
          ]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { opacity: themeAnim, overflow: 'hidden' }]}
      >
        <LinearGradient
          start={{x:0,y:0}} end={{x:1,y:0.8}}
          colors={[
            DARK_THEME.bgGradientTop,
            DARK_THEME.bg,
            DARK_THEME.bgGradientBottom,
          ]}
          style={StyleSheet.absoluteFill}
        />
        {/* Ambient tint */}
        <View style={styles.topGlowOrb} />
        <View style={styles.centerGlowOrb} />
      </Animated.View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topGlowOrb: {
    position: 'absolute',
    top: -100,
    right: -80,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(35, 170, 134, 0.09)',
  },
  centerGlowOrb: {
    position: 'absolute',
    top: '35%',
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(250, 153, 111, 0.06)',
  },
});
