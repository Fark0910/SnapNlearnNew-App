import { getCachedCards, setCachedCards } from "@/utils/cardCache";
import { getCachedImageMetadata, setCachedImageMetadata } from "@/utils/storeImageCache";
import { router, useLocalSearchParams } from "expo-router";
import { doc, getDoc, setDoc } from "firebase/firestore";
import React, { useEffect, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { scanImageForDescription } from "../utils/creatorApi";
import { normalizeScanResponse, ScanResponse } from "../utils/responseParser";
import { auth, db } from './firebase_set/firebase';
import { ImageMetadata, pickAndUploadImageForCard } from "./supabase_set/uploadImageForCard";

function normalizeImageList(raw: unknown): ImageMetadata[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((m) => m != null && typeof m === "object")
    .map((m) => {
      const o = m as Record<string, unknown>;
      return {
        imageUrl: String(o.imageUrl ?? ""),
        storagePath: String(o.storagePath ?? ""),
        description: String(o.description ?? ""),
        uploadedAt: String(o.uploadedAt ?? ""),
      };
    })
    .filter((m) => m.imageUrl.length > 0 && m.storagePath.length > 0);
}

async function persistCardImagesEverywhere(
  userId: string,
  cardUid: string,
  imageMetadata: ImageMetadata[]
) {
  await setCachedImageMetadata(userId, cardUid, imageMetadata);
  const cached = await getCachedCards(userId);
  if (cached && cached.length > 0) {
    const next = cached.map((c) =>
      c.uid === cardUid ? { ...c, imageMetadata } : c
    );
    await setCachedCards(userId, next);
  }
}

const store = () => {
  const params = useLocalSearchParams<{ cardUid?: string | string[]; title?: string | string[] }>();
  const cardUid =
    typeof params.cardUid === "string"
      ? params.cardUid
      : Array.isArray(params.cardUid)
        ? params.cardUid[0]
        : undefined;
  const title =
    typeof params.title === "string"
      ? params.title
      : Array.isArray(params.title)
        ? params.title[0]
        : undefined;
  const [images, setImages] = useState<ImageMetadata[]>([]);
  const [fullscreenImageUrl, setFullscreenImageUrl] = useState<string | null>(null);
  const [scanPopupVisible, setScanPopupVisible] = useState(false);
  const [scanPopupData, setScanPopupData] = useState<ScanResponse | null>(null);
  const [scanLoading, setScanLoading] = useState(false);

  const gotoHome = () => {
    router.push({ pathname: "/home" });
  };

  useEffect(() => {
    const loadImages = async () => {
      const user = auth.currentUser;
      if (!user || !cardUid || typeof cardUid !== "string") return;

      try {
        const cached = await getCachedImageMetadata(user.uid, cardUid);
        if (cached !== null) {
          setImages(normalizeImageList(cached));
        }
      } catch (e) {
        console.log("Store image cache read error:", e);
      }

      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists() && snap.data()?.cards) {
          const cards = snap.data().cards as any[];
          const currentCard = cards.find((c) => c.uid === cardUid);
          const list = normalizeImageList(currentCard?.imageMetadata);
          setImages(list);
          await persistCardImagesEverywhere(user.uid, cardUid, list);
        } else {
          setImages([]);
          await persistCardImagesEverywhere(user.uid, cardUid, []);
        }
      } catch (e) {
        console.log("Error loading images:", e);
      }
    };

    loadImages();
  }, [cardUid]);

  const handleUpload = async () => {
    const user = auth.currentUser;
    if (!user || !cardUid) {
      console.log("No user or card to attach image to");
      return;
    }

    const meta = await pickAndUploadImageForCard({
      userId: user.uid,
      cardUid,
    });

    if (!meta) return;

    try {
      const userRef = doc(db, "users", user.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) return;

      const cards = (snap.data()?.cards || []) as any[];
      const updatedCards = cards.map((card) =>
        card.uid === cardUid
          ? {
              ...card,
              imageMetadata: [...(card.imageMetadata ?? []), meta],
            }
          : card
      );

      await setDoc(userRef, { cards: updatedCards }, { merge: true });
      const updatedCard = updatedCards.find((c) => c.uid === cardUid);
      const nextList = normalizeImageList(updatedCard?.imageMetadata);
      setImages(nextList);
      await persistCardImagesEverywhere(user.uid, cardUid, nextList);
    } catch (e) {
      console.log("Error updating Firestore with image metadata:", e);
    }
  };

  const handleScan = async (img: ImageMetadata) => {
    const user = auth.currentUser;
    if (!user || !cardUid) return;

    if (img.description && img.description.trim() !== '') {
      try {
        const raw = JSON.parse(img.description);
        const data = normalizeScanResponse(raw);
        setScanPopupData(data);
        setScanPopupVisible(true);
      } catch {
        setScanPopupData({
          content: img.description,
          sections: [],
          confidence: '',
        });
        setScanPopupVisible(true);
      }
      return;
    }

    setScanLoading(true);
    try {
      const data = await scanImageForDescription(
        img.imageUrl,
        user.uid,
        () => auth.currentUser?.getIdToken() ?? Promise.resolve(undefined)
      );
      const descriptionStr = JSON.stringify(data);

      const userRef = doc(db, "users", user.uid);
      const snap = await getDoc(userRef);
      if (!snap.exists()) return;

      const cards = (snap.data()?.cards || []) as any[];
      const updatedCards = cards.map((card) =>
        card.uid === cardUid
          ? {
              ...card,
              imageMetadata: (card.imageMetadata ?? []).map((m: ImageMetadata) =>
                m.storagePath === img.storagePath ? { ...m, description: descriptionStr } : m
              ),
            }
          : card
      );
      await setDoc(userRef, { cards: updatedCards }, { merge: true });
      const updatedCard = updatedCards.find((c) => c.uid === cardUid);
      const nextList = normalizeImageList(updatedCard?.imageMetadata);
      setImages(nextList);
      await persistCardImagesEverywhere(user.uid, cardUid, nextList);
      setScanPopupData(data);
      setScanPopupVisible(true);
    } catch (e: any) {
      Alert.alert('Scan failed', e?.message || 'Could not scan image. Try again.');
    } finally {
      setScanLoading(false);
    }
  };

  return (
    <>
      <Image source={require("@/assets/images/base_4.png")} style={storer.backgroundimag} />

      <View style={storer.contain1}>
        <View style={storer.contain2}>
          <Animatable.View animation="fadeInDown" style={storer.contain4} duration={1000}>
            <TouchableOpacity style={storer.butt} onPress={() => gotoHome()}>
              <Ionicons name="arrow-back" size={32} color="#7e58a0" />
            </TouchableOpacity>
          </Animatable.View>

          <Animatable.View animation="fadeInDown" style={storer.contain3} duration={1000}>
            <TouchableOpacity style={storer.butt} onPress={() => console.log('Not important')}>
              <Ionicons name="clipboard-outline" size={48} color="#7e58a0" />
            </TouchableOpacity>
            <TouchableOpacity style={storer.butt} onPress={() => console.log('Not important')}>
              <Ionicons name="person" size={48} color="#7e58a0" />
            </TouchableOpacity>
          </Animatable.View>
        </View>

        <Animatable.View animation="fadeIn" duration={800} style={storer.titleWrap}>
          <Text style={storer.titleText} numberOfLines={1}>{title || 'Store'}</Text>
        </Animatable.View>

        <ScrollView
          style={storer.imageScroll}
          contentContainerStyle={storer.imageScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {images.length === 0 ? (
            <View style={storer.emptyState}>
              <Text style={storer.emptyText}>No images yet. Upload your first one!</Text>
            </View>
          ) : (
            images.map((img, index) => (
              <Animatable.View
                key={img.storagePath}
                animation="fadeInUp"
                duration={500}
                delay={index * 120}
              >
                <View style={storer.imageContainer}>
                  <View style={storer.imagePlaceholder}>
                    <Image source={{ uri: img.imageUrl }} style={storer.thumbImage} resizeMode="cover" />
                  </View>
                  <View style={storer.creator}>
                    <TouchableOpacity style={storer.update} onPress={() => setFullscreenImageUrl(img.imageUrl)}>
                      <Ionicons name="eye-outline" size={18} color="#7e58a0" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={storer.update}
                      onPress={() => handleScan(img)}
                      disabled={scanLoading}
                    >
                      <Ionicons name="scan-outline" size={18} color="#7e58a0" />
                    </TouchableOpacity>
                    <TouchableOpacity style={storer.update} onPress={() => console.log('delete')}>
                      <Ionicons name="trash" size={18} color="#7e58a0" />
                    </TouchableOpacity>
                  </View>
                </View>
              </Animatable.View>
            ))
          )}
        </ScrollView>

        <Animatable.View animation="fadeInUp" duration={500} style={storer.res}>
          <TouchableOpacity style={storer.uploadButton} onPress={handleUpload}>
            <Text style={storer.buttonText}>Upload Image</Text>
          </TouchableOpacity>
        </Animatable.View>
      </View>

      {fullscreenImageUrl !== null && (
        <Pressable style={storer.fullscreenOverlay} onPress={() => setFullscreenImageUrl(null)}>
          <Image source={{ uri: fullscreenImageUrl }} style={storer.fullscreenImage} resizeMode="contain" />
          <TouchableOpacity style={storer.fullscreenClose} onPress={() => setFullscreenImageUrl(null)}>
            <Ionicons name="close" size={32} color="#fff" />
          </TouchableOpacity>
        </Pressable>
      )}

      {scanPopupVisible && scanPopupData && (
        <View style={storer.scanOverlayWrap}>
          <Animatable.View animation="fadeInUp" duration={350} style={storer.scanPopupContainer}>
            <TouchableOpacity
              style={storer.scanCloseButton}
              onPress={() => { setScanPopupVisible(false); setScanPopupData(null); }}
            >
              <Ionicons name="close" size={24} color="#7e58a0" />
            </TouchableOpacity>
            <ScrollView
              style={storer.scanScroll}
              contentContainerStyle={storer.scanScrollContent}
              showsVerticalScrollIndicator={true}
            >
              <Text style={storer.scanLabel}>Summary</Text>
              <Text style={storer.scanContent}>{scanPopupData.content}</Text>
              {scanPopupData.sections && scanPopupData.sections.length > 0 && (
                <>
                  <Text style={storer.scanLabel}>Sections</Text>
                  {scanPopupData.sections.map((sec, i) => (
                    <View key={i} style={storer.scanSection}>
                      <Text style={storer.scanSectionTitle}>{sec.title}</Text>
                      <Text style={storer.scanSectionDetails}>{sec.details}</Text>
                    </View>
                  ))}
                </>
              )}
              {scanPopupData.confidence ? (
                <Text style={storer.scanConfidence}>Confidence: {scanPopupData.confidence}</Text>
              ) : null}
            </ScrollView>
          </Animatable.View>
        </View>
      )}
    </>
  );
};

const storer = StyleSheet.create({


  button: {
    width:'90%',
    height:'30%',
    backgroundColor: '#c9aee1',
    paddingVertical: 12, 
    paddingHorizontal: 24, 
    borderRadius: 50, 
    elevation: 3, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
  },
  button1:{
   
    width:'90%',
    height:'30%',
    backgroundColor: '#c9aee1',
    paddingVertical: 12, 
    paddingHorizontal: 24, 
    borderRadius: 50, 
    elevation: 3, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,

  },
  buttonText: {
    letterSpacing: 1.5,       
    fontFamily: 'Roboto',
    zIndex:1,
    fontSize:16,
    color: '#7e58a0',
    textAlign: 'center',
    fontWeight:"bold"
  },
  input: {
    textAlign: 'center',
    position: 'relative',
    lineHeight: 45,
    width: '80%',
    borderBottomWidth: 1.5,
    fontSize: 20,
    fontWeight: 'bold',
    color: 'darkblack',
  },
  contain1: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 30,
    paddingRight: 4,
    paddingLeft: 4,
  },
  welcome: { width: '100%', backgroundColor: 'black' },
  backgroundimag: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    width: '100%', height: '100%', resizeMode: 'cover', opacity: 0.3,
  },
  contain2: {
    flex: 1 / 8,
    flexDirection: 'row',
    width: "100%",
    justifyContent: 'center',
    alignItems: 'center',
  },
  contain3: {
    flex: 0.8,
    flexDirection: 'row',
    height: '100%',
    justifyContent: 'space-evenly',
    alignItems: 'center',
  },
  contain4: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingLeft: 6,
  },
  butt: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#c9aee1',
    borderRadius: 100,
    width: 70,
    height: 70,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
    zIndex: 100,
  },
  titleWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  titleText: {
    fontSize: 24,
    textAlign: 'center',
    color: '#7e58a0',
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },
  imageScroll: {
    flex: 1,
    width: '100%',
  },
  imageScrollContent: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  emptyState: {
    borderRadius: 30,
    marginBottom: 12,
    backgroundColor: '#c9aee1',
    opacity: 0.9,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
    paddingVertical: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#7e58a0',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  imageContainer: {
    borderRadius: 30,
    marginBottom: 12,
    backgroundColor: '#c9aee1',
    overflow: 'hidden',
    opacity: 0.9,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
  },
  imagePlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#7e58a0',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  creator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  update: {
    marginHorizontal: 8,
    backgroundColor: '#c9aee1',
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 30,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
  },
  res: {
    flex: 0,
    width: '100%',
    paddingHorizontal: 12,
    paddingBottom: 35,
    paddingTop: 4,
  },
  uploadButton: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 24,
    backgroundColor: '#c9aee1',
    borderRadius: 50,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.95)',
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullscreenImage: {
    width: '100%',
    height: '100%',
  },
  fullscreenClose: {
    position: 'absolute',
    top: 50,
    right: 20,
    padding: 10,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 24,
    zIndex: 10000,
  },
  scanOverlayWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    zIndex: 20000,
    elevation: 20,
    paddingHorizontal: 16,
  },
  scanPopupContainer: {
    backgroundColor: '#c9aee1',
    borderRadius: 30,
    width: '92%',
    maxWidth: 420,
    height: '68%',
    opacity: 1,
    borderWidth: 2,
    borderColor: 'rgba(126, 88, 160, 0.45)',
    elevation: 25,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    overflow: 'hidden',
  },
  scanCloseButton: {
    position: 'absolute',
    right: 15,
    top: 15,
    zIndex: 1100,
    backgroundColor: '#c9aee1',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
  },
  scanScroll: {
    flex: 1,
    maxHeight: '100%',
  },
  scanScrollContent: {
    padding: 20,
    paddingTop: 50,
    paddingBottom: 24,
  },
  scanLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#7e58a0',
    marginBottom: 8,
    marginTop: 12,
  },
  scanContent: {
    fontSize: 15,
    color: '#7e58a0',
    lineHeight: 22,
    marginBottom: 4,
  },
  scanSection: {
    marginTop: 12,
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(126, 88, 160, 0.15)',
    borderRadius: 16,
  },
  scanSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#7e58a0',
    marginBottom: 6,
  },
  scanSectionDetails: {
    fontSize: 14,
    color: '#7e58a0',
    lineHeight: 20,
    opacity: 0.95,
  },
  scanConfidence: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7e58a0',
    marginTop: 16,
  },
});


export default store;
