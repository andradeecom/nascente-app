import { apiOrigin } from '@/lib/api-config';
import { apiRequest, apiUserId } from '@/lib/api';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { supabase } from '@/lib/supabase';
import { AVATAR_BUCKET, pathFromPublicUrl } from '@/lib/avatar-url';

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
  if (apiOrigin()) {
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
  const { data: sessionData } = await supabase.auth.getSession();
  const uid = sessionData.session?.user.id;
  if (!uid) throw new Error('NO_SESSION');

  const processedUri = await processAvatarImage(localUri);
  const path = `${uid}/avatar-${Date.now()}.jpg`;

  const bytes = await new File(processedUri).arrayBuffer();

  const { error } = await supabase.storage.from(AVATAR_BUCKET).upload(path, bytes, {
    contentType: 'image/jpeg',
  });
  if (error) throw error;

  const previousPath = pathFromPublicUrl(previousUrl);
  if (previousPath && previousPath !== path && previousPath.startsWith(`${uid}/`)) {
    // remove() returns 200 even when nothing is deleted unless a SELECT policy exists.
    const { error: removeError } = await supabase.storage.from(AVATAR_BUCKET).remove([previousPath]);
    if (removeError) console.warn('[avatar-storage] failed to remove previous avatar', removeError);
  }

  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
