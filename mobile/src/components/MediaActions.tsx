import React, { useState } from 'react';
import { Text, View, TouchableOpacity } from 'react-native';
import * as Picker from 'expo-image-picker';
import { useAppContext } from '../context/AppContext';
import { apiDeleteMedia } from '../services/backendApi';

interface Props {
  video?: boolean;
  busy: boolean;
  assetId: string | null;
  onSelect: (file: Picker.ImagePickerAsset) => Promise<void>;
  onDelete: () => void;
}

export function MediaActions({ video, busy, assetId, onSelect, onDelete }: Props) {
  const { theme, isDemoSession, profile } = useAppContext();
  const [status, setStatus] = useState('');
  if (isDemoSession) return null;

  async function pick() {
    setStatus('');
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: video ? ['videos'] : ['images'],
        videoMaxDuration: 30,
        quality: 0.8,
      });
      if (result.canceled) return;
      const file = result.assets[0];
      if (video && file.duration != null && file.duration > 30000) {
        setStatus('Choose a video of 30 seconds or less.');
        return;
      }
      await onSelect(file);
    } catch {
      setStatus('Could not open this file. Please try again.');
    }
  }

  async function remove() {
    if (!assetId) return;
    try {
      await apiDeleteMedia(assetId);
      onDelete();
      setStatus('Upload removed.');
    } catch {
      setStatus('Could not remove this upload. Try again.');
    }
  }

  return (
    <View style={{ gap: 12, paddingVertical: 14, alignItems: 'center' }}>
      {profile.aiConsent ? (
        <TouchableOpacity
          disabled={busy}
          onPress={pick}
          style={{ padding: 12, backgroundColor: theme.surfaceAlt, borderRadius: 18 }}
        >
          <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
            {video ? 'Upload a video · up to 30s' : 'Upload a meal photo'}
          </Text>
        </TouchableOpacity>
      ) : (
        <Text style={{ color: theme.textSecondary }}>
          Enable AI processing in Menu → Goals &amp; Biometrics to upload media.
        </Text>
      )}
      {assetId && (
        <TouchableOpacity disabled={busy} onPress={remove}>
          <Text style={{ color: theme.danger }}>Delete last upload</Text>
        </TouchableOpacity>
      )}
      {status ? <Text style={{ color: theme.textSecondary }}>{status}</Text> : null}
    </View>
  );
}
