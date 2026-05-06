import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "snapnlearn:cards:";

/** Matches Firestore `users/{uid}.cards[]` shape used on Home. */
export type CachedCard = {
  uid: string;
  keyz: number;
  title: string;
  text: string;
  imageMetadata?: {
    imageUrl: string;
    storagePath: string;
    description: string;
    uploadedAt: string;
  }[];
};

export function cardsCacheKey(userId: string): string {
  return `${PREFIX}${userId}`;
}

export async function getCachedCards(userId: string): Promise<CachedCard[] | null> {
  try {
    const raw = await AsyncStorage.getItem(cardsCacheKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed as CachedCard[];
  } catch {
    return null;
  }
}

export async function setCachedCards(userId: string, cards: CachedCard[]): Promise<void> {
  try {
    await AsyncStorage.setItem(cardsCacheKey(userId), JSON.stringify(cards));
  } catch (e) {
    console.log("Card cache write error:", e);
  }
}

export async function clearCardsCache(userId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(cardsCacheKey(userId));
  } catch {
    /* ignore */
  }
}
