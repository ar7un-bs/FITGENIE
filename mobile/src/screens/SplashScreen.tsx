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
import { BrandMark } from '../components/BrandMark';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;
export function SplashScreen({ navigation }: Props) {
  const { startDemo } = useAppContext();
  const { height, width } = useWindowDimensions();
  const size = Math.min(42, width * 0.096, height * 0.048);
  return (
    <View style={{ flex: 1, backgroundColor: '#DCF1E7', alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 560, flex: 1 }}>
        <ImageBackground
          source={require('../../assets/studio/welcome.jpg')}
          resizeMode="cover"
          style={{
            position: 'absolute',
            top: 0,
            width: '100%',
            height: Math.min(height - 128, width * 1.56, 840),
          }}
        >
          <LinearGradient
            colors={['#DCF1E700', '#DCF1E7']}
            style={{ position: 'absolute', bottom: 0, height: '18%', width: '100%' }}
          />
        </ImageBackground>
        <SafeAreaView style={{ flex: 1, justifyContent: 'space-between', paddingHorizontal: 25 }}>
          <View style={{ marginTop: 20, gap: height > 700 ? 34 : 15 }}>
            <BrandMark size={38} color="#086853" />
            <Text
              style={{
                fontSize: size,
                lineHeight: size * 1.11,
                letterSpacing: -1.5,
                fontWeight: '700',
                color: '#12392F',
              }}
            >
              Move well.{'\n'}Eat well.{'\n'}
              <Text style={{ color: '#08755F' }}>Feel good.</Text>
            </Text>
          </View>
          <View style={{ marginBottom: 10, alignItems: 'center', width: '100%' }}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => navigation.replace('Auth', { initialMode: 'register' })}
              style={{
                backgroundColor: '#097963',
                width: '100%',
                height: 54,
                borderRadius: 27,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ fontSize: 16, color: '#FFFFFF', fontWeight: '700' }}>
                Create Account
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.replace('Auth', { initialMode: 'login' })}
              style={styles.link}
            >
              <Text style={{ color: '#28493D' }}>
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
              <Text style={{ fontSize: 13, color: '#295E50', fontWeight: '600' }}>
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
