import type { ImageMetadata } from "@/app/supabase_set/uploadImageForCard";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** One blob per user: { [cardUid]: ImageMetadata[] } — easy to clear on logout */
const PREFIX = "snapnlearn:storeImages:";

export function storeImagesCacheKey(userId: string): string {
  return `${PREFIX}${userId}`;
}

type StoreImagesMap = Record<string, ImageMetadata[]>;

async function readMap(userId: string): Promise<StoreImagesMap> {
  try {
    const raw = await AsyncStorage.getItem(storeImagesCacheKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    return parsed as StoreImagesMap;
  } catch {
    return {};
  }
}

async function writeMap(userId: string, map: StoreImagesMap): Promise<void> {
  try {
    await AsyncStorage.setItem(storeImagesCacheKey(userId), JSON.stringify(map));
  } catch (e) {
    console.log("Store image cache write error:", e);
  }
}

export async function getCachedImageMetadata(
  userId: string,
  cardUid: string
): Promise<ImageMetadata[] | null> {
  const map = await readMap(userId);
  if (!(cardUid in map)) return null;
  const list = map[cardUid];
  if (!Array.isArray(list)) return null;
  return list;
}

/** Pass empty array to cache "no images" for this card */
export async function setCachedImageMetadata(
  userId: string,
  cardUid: string,
  images: ImageMetadata[]
): Promise<void> {
  const map = await readMap(userId);
  map[cardUid] = images;
  await writeMap(userId, map);
}

export async function clearStoreImagesCacheForUser(userId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(storeImagesCacheKey(userId));
  } catch {
    /* ignore */
  }
}
