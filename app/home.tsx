import { router, useLocalSearchParams } from "expo-router";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as Animatable from 'react-native-animatable';
import { Card } from 'react-native-paper';
import Swiper from 'react-native-swiper';
import uuid from 'react-native-uuid';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { auth, db } from './firebase_set/firebase';
import {
  clearCardsCache,
  getCachedCards,
  setCachedCards,
  type CachedCard,
} from '@/utils/cardCache';
import { clearStoreImagesCacheForUser } from '@/utils/storeImageCache';

function normalizeCards(rawCards: unknown[]): CachedCard[] {
  return rawCards.map((c: any, index) => ({
    uid: (c?.uid as string) || (uuid.v4() as string),
    keyz: typeof c?.keyz === 'number' ? c.keyz : index + 1,
    title: String(c?.title ?? ''),
    text: String(c?.text ?? ''),
    imageMetadata: Array.isArray(c?.imageMetadata) ? c.imageMetadata : [],
  }));
}

let card_d: CachedCard[] = [{
  uid: uuid.v4() as string,
  keyz: 1,
  title: "Base Card",
  text: "This is base card",
  imageMetadata: []
}];

const home = () => {
  const { user } = useLocalSearchParams();

  const [cardadd, setcard] = useState<CachedCard[]>(card_d);
  const [overlay, setlay] = useState({ lay: false, id: 0 });
  const [head, sethead] = useState('');
  const [subhead, setsubhead] = useState('');
  const [currentUser, setCurrentUser] = useState<any>(null);


  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setCurrentUser(user);

        // Stale-while-revalidate: show cached cards immediately
        try {
          const cached = await getCachedCards(user.uid);
          if (cached && cached.length > 0) {
            setcard(normalizeCards(cached));
          }
        } catch (e) {
          console.log("Card cache read error:", e);
        }

        try {
          const snap = await getDoc(doc(db, "users", user.uid));
          if (snap.exists() && snap.data()?.cards) {
            const rawCards = snap.data().cards as unknown[];
            const normalized = normalizeCards(rawCards);
            setcard(normalized);
            await setCachedCards(user.uid, normalized);
          } else {
            setcard(card_d);
            await setCachedCards(user.uid, card_d);
          }
        } catch (e) {
          console.log("Error fetching cards:", e);
        }
      } else {
        setCurrentUser(null);
        setcard(card_d);
      }
    });
    return () => unsub();
  }, []);


 const syncToFirestore = async (cards: CachedCard[]) => {
    if (!currentUser) return;
    try {
      await setDoc(doc(db, "users", currentUser.uid), { cards }, { merge: true });
      await setCachedCards(currentUser.uid, cards);
    } catch (e) {
      console.log("Sync error:", e);
    }
  };



  const addcard = () => {
    setcard((prev_d) => {
      const newCard: CachedCard = {
        uid: uuid.v4() as string,
        keyz: prev_d.length + 1,
        title: "New Card",
        text: "React Native is an open-source UI software framework ",
        imageMetadata: []
      };
      const newCards = [...prev_d, newCard];
      syncToFirestore(newCards);
      return newCards;
    });
  };

  const handlesub = () => {
    setcard((prev) => {
      const updated = prev.map((i) =>
        i.keyz === overlay.id
          ? { ...i, title: head, text: subhead }
          : i
      );
      syncToFirestore(updated);
      return updated;
    });
    setlay({ lay: false, id: 0 });
    sethead('');
    setsubhead('');
  };

  const edit = (wake:number) => {
    const cardToEdit = cardadd.find(card => card.keyz === wake);
    if (cardToEdit) {
      sethead(cardToEdit.title);
      setsubhead(cardToEdit.text);
    }
    setlay({ lay: true, id: wake });
  };

  const del = (wake:number) => {
    setcard((prev_d) => {
      const new_d = prev_d.filter((k) => k.keyz != wake);
      const finalCards = new_d.length === 0
        ? [{
            uid: uuid.v4() as string,
            keyz: 1,
            title: "Base Card",
            text: "About React Natives development",
            imageMetadata: []
          } as CachedCard]
        : new_d;
      syncToFirestore(finalCards);
      return finalCards;
    });
  };
  
const handleLogout = async () => {
  try {
    const uid = auth.currentUser?.uid;
    if (uid) {
      await clearCardsCache(uid);
      await clearStoreImagesCacheForUser(uid);
    }
    await signOut(auth); // <- use imported auth
    console.log("Logged out successfully");
    
    router.push({ pathname: "/", params: { out: "logout successful" } });
    
  } catch (error) {
    console.log("Logout error:", error);
  }
};
const gotoStore = (cardUid: string, title: string) => {
  router.push({ pathname: "/store", params: { cardUid, title } });
};

  return (
    <>
      <Image source={require("@/assets/images/base_4.png")} style={homer.backgroundimag} />

      <View style={homer.contain1}>
        <View style={homer.contain2}>
          <Animatable.View animation="fadeInDown" style={homer.contain4} duration={1000}>
            <TouchableOpacity style={homer.butt} onPress={() => handleLogout()}>
              <Ionicons name="arrow-back" size={32} color="#7e58a0" />
            </TouchableOpacity>
          </Animatable.View>

          <Animatable.View animation="fadeInDown" style={homer.contain3} duration={1000}>
            <TouchableOpacity style={homer.butt} onPress={() => console.log('Pressed')}>
              <Ionicons name="clipboard-outline" size={48} color="#7e58a0" />
            </TouchableOpacity>
            <TouchableOpacity style={homer.butt} onPress={() => console.log('Pressed')}>
              <Ionicons name="person" size={48} color="#7e58a0" />
            </TouchableOpacity>
          </Animatable.View>
        </View>

        <Animatable.View animation="fadeIn" duration={1000} style={homer.contain5}>
          <Swiper autoplayTimeout={4} autoplay={true} showsPagination={true} style={homer.swip}>
            <Image style={homer.slidimag} source={require("@/assets/images/slid_1.jpg")} />
            <Image style={homer.slidimag} source={require("@/assets/images/slid_2.jpg")} />
            <Image style={homer.slidimag} source={require("@/assets/images/slid_3.jpg")} />
          </Swiper>
        </Animatable.View>

        <View style={homer.welcome}></View>

        <Animatable.View duration={1200} animation="fadeInUp" style={homer.contain6}>
          <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} style={homer.scroll}>
            {cardadd.map((i) => (
              <Card key={i.uid} style={homer.cards}>
                <Card.Title titleStyle={{ fontSize: 24, textAlign: 'center', color: '#7e58a0' }} title={i.title} />
                <Card.Content>
                  <ScrollView style={homer.cardscroll}>
                    <Text style={homer.carder}>{i.text}</Text>
                  </ScrollView>
                </Card.Content>
                <View style={homer.creator}>
                  <TouchableOpacity style={homer.update} onPress={() => gotoStore(i.uid, i.title)}>
                    <Ionicons name="eye-outline" size={18} color="#7e58a0" />
                  </TouchableOpacity>
                  <TouchableOpacity style={homer.update} onPress={() => edit(i.keyz)}>
                    <Ionicons name="create" size={18} color="#7e58a0" />
                  </TouchableOpacity>
                  <TouchableOpacity style={homer.update} onPress={() => del(i.keyz)}>
                    <Ionicons name="trash" size={18} color="#7e58a0" />
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </ScrollView>
        </Animatable.View>

        <Animatable.View animation="fadeInRight" duration={1200} style={homer.contain7}>
          <TouchableOpacity style={homer.add} onPress={addcard}>
            <Ionicons name="add" size={30} color="#7e58a0" />
          </TouchableOpacity>
        </Animatable.View>

        {/* Overlay Form */}
        <View style={{
          display: overlay.lay ? "flex" : "none",
          position: 'absolute',
          flex: 1,
          top: 230,
          width: '100%',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
        }}>
          <View style={homer.formContainer}>
            <TouchableOpacity
              style={homer.closeButton}
              onPress={() => setlay({ lay: false, id: 0 })}
            >
              <Ionicons name="close" size={24} color="#7e58a0" />
            </TouchableOpacity>

            <TextInput value={head} onChangeText={sethead} style={homer.input} placeholder="Enter card name" placeholderTextColor="black" autoCapitalize="none" />
            <TextInput value={subhead} onChangeText={setsubhead} style={homer.input} placeholder="Enter text" placeholderTextColor="black" />
            <TouchableOpacity style={homer.button} onPress={handlesub}>
              <Text style={homer.buttonText}>SUBMIT</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </>
  );
};

const homer = StyleSheet.create({
  closeButton: {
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
  formContainer: {
    zIndex: 1000,
    position: 'relative',
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#c9aee1',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
    borderRadius: 30,
    width: '87%',
    maxWidth: '95%',
    height: 370,
    opacity: 0.9,
  },
  cardscroll: {
    width: '100%',
    height: 100,
    paddingLeft: 8,
    paddingRight: 8,
    paddingTop: 0,
  },
  button: {
    width: '70%',
    height: '15%',
    backgroundColor: '#c9aee1',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 50,
    elevation: 3,
    top: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
  },
  buttonText: {
    letterSpacing: 1.5,
    fontFamily: 'Roboto',
    zIndex: 1,
    fontSize: 20,
    color: '#7e58a0',
    textAlign: 'center',
    fontWeight: "bold"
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
    paddingTop: 15,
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
  contain5: {
    flex: 0.44,
    flexDirection: 'row',
    width: "100%",
    justifyContent: 'center',
    alignItems: 'center',
    top: 0,
  },
  contain6: {
    flex: 0.45,
    width: "100%",
    top: 5,
    padding: 5,
    justifyContent: 'flex-start',
    alignItems: 'flex-start',
  },
  scroll: { width: '100%', flex: 1, paddingLeft: 8, paddingRight: 8, paddingTop: 0 },
  cards: {
    borderRadius: 30,
    marginRight: 10,
    height: 280,
    width: 350,
    opacity: 0.8,
  },
  carder: { fontSize: 16, color: '#7e58a0' },
  creator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingRight: 10,
    paddingBottom: 5,
    marginTop: 50,
    height: "32%",
  },
  update: {
    zIndex: 200,
    height: "40%",
    marginRight: 8,
    backgroundColor: '#c9aee1',
    width: "20%",
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 30,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
  },
  contain7: {
    zIndex: 100,
    position: 'absolute',
    width: '100%',
    flex: 1 / 9,
    paddingBottom: 5,
    paddingRight: 12,
    justifyContent: 'center',
    alignItems: 'flex-end',
    top: 710,
    bottom: 0,
  },
  add: {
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
  },
  slidimag: {
    borderRadius: 40,
    width: '100%',
    height: '98%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
    opacity: 0.9,
    resizeMode: 'stretch',
  },
  swip: { height: '100%' }
});

export default home;
