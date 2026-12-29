import React from 'react';
import {
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { RootStackParamList } from '../types/navigation';
import { useAppContext } from '../context/AppContext';
import { LandingMark } from '../components/LaunchIntro';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;
export function SplashScreen({ navigation }: Props) {
  const { startDemo, theme } = useAppContext();
  const { height, width } = useWindowDimensions();
  const dark = theme.mode === 'dark';
  const size = Math.min(42, width * 0.096, height * 0.048);
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 560, flex: 1 }}>
        <ImageBackground
          source={require('../../assets/studio/welcome.jpg')}
          resizeMode="cover"
          imageStyle={{ filter: 'grayscale(100%)' }}
          style={{
            position: 'absolute',
            top: 0,
            width: '100%',
            height: Math.min(height - 128, width * 1.56, 840),
          }}
        >
          <LinearGradient
            colors={
              dark
                ? ['#121212D9', '#12121266', '#12121200', theme.bg]
                : ['#FFFFFF44', '#FFFFFF00', '#FFFFFF00', theme.bg]
            }
            locations={[0, 0.46, 0.75, 1]}
            style={{ position: 'absolute', bottom: 0, height: '100%', width: '100%' }}
          />
        </ImageBackground>
        <SafeAreaView style={{ flex: 1, justifyContent: 'space-between', paddingHorizontal: 25 }}>
          <View style={{ marginTop: 20, gap: height > 700 ? 34 : 15 }}>
            <View
              style={{
                backgroundColor: theme.accent,
                width: 50,
                height: 50,
                borderRadius: 17,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <LandingMark size={31} color={theme.onAccent} />
            </View>
            <Text
              style={{
                fontSize: size,
                lineHeight: size * 1.11,
                letterSpacing: -1.5,
                fontWeight: '700',
                color: theme.textPrimary,
              }}
            >
              Move well.{'\n'}Eat well.{'\n'}
              <Text
                style={{
                  color: dark ? theme.accent : theme.onAccent,
                  backgroundColor: dark ? 'transparent' : theme.accent,
                }}
              >
                Feel good.
              </Text>
            </Text>
          </View>
          <View style={{ marginBottom: 10, alignItems: 'center', width: '100%' }}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => navigation.replace('Auth', { initialMode: 'register' })}
              style={{
                backgroundColor: theme.accent,
                width: '100%',
                height: 54,
                borderRadius: 27,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 16, color: theme.onAccent, fontWeight: '700' }}>
                Create Account
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.replace('Auth', { initialMode: 'login' })}
              style={styles.link}
            >
              <Text style={{ color: theme.textSecondary }}>
                Already have an account? <Text style={{ fontWeight: '700' }}>Log in</Text>
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={styles.link}
              onPress={async () => {
                await startDemo();
                navigation.replace('ProfileSetup', { isEditing: false });
              }}
            >
              <Text style={{ fontSize: 13, color: theme.textPrimary, fontWeight: '600' }}>
                Quick Demo · No email needed
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({ link: { justifyContent: 'center', minHeight: 44 } });
