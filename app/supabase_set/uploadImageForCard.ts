import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from './supaStore';

export type ImageMetadata = {
  imageUrl: string;
  storagePath: string;
  description: string;
  uploadedAt: string;
};

type UploadParams = {
  userId: string;
  cardUid: string;
};

export const pickAndUploadImageForCard = async (
  { userId, cardUid }: UploadParams
): Promise<ImageMetadata | null> => {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    console.log('Permission to access media library was denied');
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    quality: 0.8,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return null;
  }

  const asset = result.assets[0];
  const uri = asset.uri;

  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const byteCharacters = global.atob
      ? global.atob(base64)
      : Buffer.from(base64, 'base64').toString('binary');

    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);

    const ext = asset.fileName?.split('.').pop() || 'jpg';
    const fileName = `${Date.now()}.${ext}`;
    const storagePath = `${userId}/${cardUid}/${fileName}`;

    // Pass Uint8Array directly; RN doesn't support new Blob([ArrayBufferView])
    const { error: uploadError } = await supabase
      .storage
      .from('snap_images')
      .upload(storagePath, byteArray, {
        cacheControl: '3600',
        upsert: false,
        contentType: asset.mimeType || 'image/jpeg',
      });

    if (uploadError) {
      console.log('Supabase upload error:', uploadError.message);
      return null;
    }

    const { data } = supabase
      .storage
      .from('snap_images')
      .getPublicUrl(storagePath);

    const imageUrl = data.publicUrl;

    const metadata: ImageMetadata = {
      imageUrl,
      storagePath,
      description: '',
      uploadedAt: new Date().toISOString(),
    };

    return metadata;
  } catch (e: any) {
    console.log('Upload flow error:', e?.message || e);
    return null;
  }
};

