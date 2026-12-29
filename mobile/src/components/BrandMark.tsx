import React from 'react';
import { Image } from 'react-native';

export function BrandMark({ size, color }: { size: number; color: string }) {
  return <Image source={require('../../assets/mark.png')} resizeMode="contain"
    accessibilityLabel="FitGenie" style={{ width: size, height: size, tintColor: color }} />;
}
