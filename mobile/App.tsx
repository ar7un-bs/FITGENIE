import { LaunchIntro } from "./src/components/LaunchIntro";
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useAppContext } from './src/context/AppContext';
import { AppNavigator } from './src/navigation/AppNavigator';

function RootShell() {
  const { theme, themeMode } = useAppContext();
  const [intro, setIntro] = React.useState(true);
  const finishIntro = React.useCallback(() => setIntro(false), []);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <StatusBar hidden={intro} style={themeMode === 'dark' ? 'light' : 'dark'} />
      <View style={{ flex: 1 }} accessibilityElementsHidden={intro} importantForAccessibility={intro ? "no-hide-descendants" : "auto"}>
        <AppNavigator />
      </View>
      {intro && <LaunchIntro onFinish={finishIntro} />}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <RootShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
