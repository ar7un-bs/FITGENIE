import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';

const avatar = (userId: string) => new File(Paths.document, `profile-${userId}.jpg`);

export async function getLocalAvatarUri(userId: string): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const file = avatar(userId);
  return file.exists ? `${file.uri}?t=${Date.now()}` : null;
}

export function saveLocalAvatar(userId: string, source: string) {
  removeLocalAvatar(userId);
  new File(source).copy(avatar(userId));
  return getLocalAvatarUri(userId);
}

export function removeLocalAvatar(userId: string) {
  if (Platform.OS !== 'web' && avatar(userId).exists) avatar(userId).delete();
}
