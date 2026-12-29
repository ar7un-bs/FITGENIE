import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppContext } from '../context/AppContext';

const photos = [
  require('../../assets/studio/move-0.jpg'),
  require('../../assets/studio/move-1.jpg'),
  require('../../assets/studio/move-2.jpg'),
];

export function SessionPhoto({
  kind,
  title,
  caption,
  onPress,
  action,
}: {
  kind: 0 | 1 | 2;
  title: string;
  caption: string;
  onPress: () => void;
  action: string;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={title + ', ' + action}
      onPress={onPress}
      activeOpacity={0.88}
      style={{ borderRadius: 22, overflow: 'hidden' }}
    >
      <View
        style={{
          aspectRatio: 2.92,
          minHeight: 119,
          width: '100%',
          justifyContent: 'center',
          paddingLeft: 18,
        }}
      >
        <Image
          source={photos[kind]}
          resizeMode="cover"
          style={{
            filter: 'grayscale(100%)',
            position: 'absolute',
            left: 0,
            top: 0,
            width: '100%',
            height: '100%',
          }}
        />
        <View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,228,45,0.20)' }]}
        />
        <View style={{ width: '55%', gap: 5 }}>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ color: '#393931', fontSize: 12, fontWeight: '600' }}
          >
            {caption}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ fontSize: 22, fontWeight: '700', letterSpacing: -0.75, color: '#171717' }}
          >
            {title}
          </Text>
          <View
            style={{
              flexDirection: 'row',
              gap: 6,
              alignItems: 'center',
              marginTop: 6,
              alignSelf: 'flex-start',
              borderRadius: 22,
              backgroundColor: '#FFEA00',
              paddingHorizontal: 13,
              paddingVertical: 8,
            }}
          >
            <Text style={{ color: '#141414', fontSize: 12, fontWeight: '700' }}>{action}</Text>
            <Ionicons name="arrow-forward" size={14} color="#141414" />
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function WeekStrip({ index, select }: { index: number; select: (i: number) => void }) {
  const { theme } = useAppContext();
  const today = (new Date().getDay() + 6) % 7;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 3 }}>
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name, i) => (
        <TouchableOpacity
          key={name}
          accessibilityRole="button"
          accessibilityState={{ selected: index === i }}
          accessibilityLabel={name + (i === today ? ', today' : '')}
          onPress={() => select(i)}
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            height: 44,
            borderRadius: 16,
            backgroundColor: i === index ? theme.accent : theme.surface,
          }}
        >
          <Text
            style={{
              fontSize: 12,
              fontWeight: '600',
              color: index === i ? theme.onAccent : theme.textSecondary,
            }}
          >
            {name}
          </Text>
          {i === today && (
            <View
              style={{
                position: 'absolute',
                bottom: 5,
                width: 4,
                height: 4,
                borderRadius: 2,
                backgroundColor: index === i ? theme.onAccent : theme.accent,
              }}
            />
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
}

export const ui = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  card: { borderRadius: 23, padding: 18, borderWidth: 1 },
  title: { fontSize: 18, letterSpacing: -0.45, fontWeight: '700' },
  small: { fontSize: 12, fontWeight: '500' },
});
