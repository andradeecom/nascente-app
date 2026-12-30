import { apiRequest, apiUserId } from '@/lib/api';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

const AVATAR_EDGE_PX = 512;
const AVATAR_COMPRESS = 0.7;

async function processAvatarImage(localUri: string): Promise<string> {
  const ref = await ImageManipulator.manipulate(localUri)
    .resize({ width: AVATAR_EDGE_PX, height: AVATAR_EDGE_PX })
    .renderAsync();
  const result = await ref.saveAsync({ compress: AVATAR_COMPRESS, format: SaveFormat.JPEG });
  return result.uri;
}

export async function uploadAvatar(localUri: string, previousUrl?: string | null): Promise<string> {
  const owner = apiUserId();
  if (!owner) throw new Error('NO_SESSION');
  const form = new FormData();
  form.append('file', {
    uri: await processAvatarImage(localUri),
    name: 'avatar.jpg',
    type: 'image/jpeg',
  } as unknown as Blob);
  return (await apiRequest<{ avatar_url: string }>('/me/avatar', { owner, body: form })).avatar_url;
}
