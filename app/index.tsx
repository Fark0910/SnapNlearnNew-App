import React, { useState, useEffect } from 'react';
import { router } from 'expo-router';
import {View, Text, Image, ScrollView, TextInput,StyleSheet, TouchableOpacity,Alert,Dimensions} from 'react-native';
// Absolute path approach if `@` is configured correctly
import { auth } from './firebase_set/firebase';



import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile} from 'firebase/auth';
import * as Animatable from 'react-native-animatable';
const { width, height } = Dimensions.get('window');
//import { Button } from 'react-native';
//import FastImage from 'react-native-fast-image';
import {Video} from 'expo-av'
//import { Button } from 'react-native-paper';
// <Button mode="contained" style={bakar.butt}onPress={() => console.log('Pressed')}>
//Press Me
//</Button>

//import { Button } from 'react-native-elements';
//<Button title="Click Me" onPress={() => alert('Clicked!')} />
//import { Button } from 'tamagui';

//<Button>Click Me</Button>


//checking buttons



const arr=[require("@/assets/images/wandering.png"),require("@/assets/images/wandering_5.png"),require("@/assets/images/ssphone.png")]
let i=0;

const App = () => {
  const [set,setter]=useState(i)
  const [forming,former]=useState(0)
  const [log,loger]=useState(0)
  const [name,setname]=useState('')
  const [email,setemail]=useState('')
  const [pass,setpass]=useState('')

  // Carousel: run timer only after commit, clear on unmount or when slide changes
  useEffect(() => {
    const id = setTimeout(() => {
      setter((prev) => (prev === 2 ? 0 : prev + 1));
    }, 8000);
    return () => clearTimeout(id);
  }, [set]);

  const checker= arr[set]==require("@/assets/images/ssphone.png")?"taker.imags":"taker.imagi";
  const goback=()=>{
    former(0);
    loger(0);
    setemail('');
    setpass('');
    setname('');

  }
  const handlelog = async () => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, pass);
      const user = userCredential.user;
      console.log("You are in!!")
      console.log('User Email:', user.email);
      console.log('Username (DisplayName):', user.displayName); 
      console.log('UID:', user.uid);
        
      setemail('');
      setpass('');
      setTimeout(()=>{
  
        router.push({ pathname: "/home", params: { user: user.displayName } });
        

      },2000)
      
    } catch (err: any) {
      console.log(err.message);
    }
  };
  const handleRegister = async () => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth,email,pass);
      console.log('User Registered');
      await updateProfile(userCredential.user, {
        displayName: name,
      });
      setname('');
      setemail('');
      setpass('');
      
    } catch (err: any) {
      console.log(err.message);
    }
  };
 

  return (
    <View style={taker.loger}>
      {(!forming && !log) ? (
        <>
          <Image source={require("@/assets/images/Backy.jpg")} style={taker.backgroundimag} />
          <Animatable.Image animation="fadeIn" duration={200} source={require("@/assets/images/snap.png")} style={taker.snap} />
          <Text style={taker.texi}>SnapNLearn</Text>
          <View style={taker.imares}>
          <Animatable.Image animation="fadeIn" duration={800} source={arr[set]} style={checker === "taker.imags" ? taker.imags : taker.imagi} />
          </View>
          <Animatable.View  animation="fadeInUp" duration={500} style={taker.res}>
            
          <TouchableOpacity style={taker.button} onPress={() => loger(1)}>
            <Text style={taker.buttonText}>LOGIN</Text>
          </TouchableOpacity>
          <TouchableOpacity style={taker.button1} onPress={() => former(1)}>
            <Text style={taker.buttonText}>REGISTER</Text>
          </TouchableOpacity>
          </Animatable.View>
        
        </>
      ) : (log) ? (
        <>
          <Image source={require("@/assets/images/Backy.jpg")} style={taker.backgroundimag} />
          <Animatable.Image animation="zoomIn" duration={500} source={require("@/assets/images/snap.png")} style={taker.snap} />
          <Text style={taker.texi}>SnapNLearn</Text>
          
           <Animatable.View animation="fadeInUp" duration={1000} style={taker.formContainer}>
            <Image source={require("@/assets/images/logi.png")} style={taker.logi} />

            <TextInput value={email} onChangeText={setemail} style={taker.input} placeholder="Enter your email" placeholderTextColor="black" keyboardType="email-address" autoCapitalize="none" />
            <TextInput value={pass} onChangeText={setpass} style={taker.input} placeholder="Enter your password" placeholderTextColor="black" secureTextEntry={true} />
            
          </Animatable.View>
          
          <TouchableOpacity style={taker.sub} onPress={handlelog}>
            <Text style={taker.buttonText}>Submit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={taker.sub1} onPress={goback}>
            <Text style={taker.buttonText}>Go Back</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Image source={require("@/assets/images/Backy.jpg")} style={taker.backgroundimag} />
          <Animatable.Image animation="zoomIn" duration={500} source={require("@/assets/images/snap.png")} style={taker.snap} />
          <Text style={taker.texi}>SnapNLearn</Text>
  
          <Animatable.View animation="fadeInUp" duration={800} style={taker.formContainer}>
          <Image source={require("@/assets/images/user.png")} style={taker.logi} />

            <TextInput value={name} onChangeText={setname} style={taker.input} placeholder="Enter your name" placeholderTextColor="black" />
            <TextInput value={email} onChangeText={setemail} style={taker.input} placeholder="Enter your email" placeholderTextColor="black" keyboardType="email-address" autoCapitalize="none" />
            <TextInput value={pass} onChangeText={setpass} style={taker.input} placeholder="Enter your password" placeholderTextColor="black" secureTextEntry={true} />
            
          </Animatable.View>
        
          <TouchableOpacity style={taker.sub} onPress={handleRegister}>
            <Text style={taker.buttonText}>SUBMIT</Text>
          </TouchableOpacity>
          <TouchableOpacity style={taker.sub1} onPress={goback}>
            <Text style={taker.buttonText}>GO BACK</Text>
          </TouchableOpacity>
         
        </>
      )}
    </View>
  );
  
};
const taker=StyleSheet.create({

  formContainer:{
    flex:1,
    justifyContent:'center',
    alignItems:'center',
    backgroundColor:'#c9aee1',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
    borderRadius:30,
    width:'80%',
    maxWidth:'85%',
    maxHeight:'63%',
    opacity:0.7,
    top:30,
  },
  input:{
    textAlign:'center',
    position:'relative',
    lineHeight:45,
    width:'80%',
    borderBottomWidth:1.5,
    fontSize:20,
    fontWeight:'bold',
    color:'darkblack',

  },
  sub:{
    top:60,
    position:'relative',
    width:'90%',
    height:'7%',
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
  sub1:{
    top:70,
   
    position:'relative',
    width:'90%',
    height:'7%',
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

  backgroundimag: {
   
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height:'100%',
    resizeMode:'cover',
    opacity:0.2,
  
  
  },

  loger:{
    flex:1,
    justifyContent:'center',
    alignItems: 'center',
    width:'100%',   
  
  },
 
  imagi:{
    zIndex:1,
    width: 350,
    height: 500,
    opacity:0.95,
   
  },
  texi:{
    borderRadius:40,
    boxShadow:'black',
    backgroundColor:'#c9aee1',
    width:'80%',
    height:'9.5%',
    textAlign:'center',
    top:40,
    position:'absolute',
    letterSpacing: 1.5,       
    fontFamily: 'Roboto',
    zIndex:1,
    fontSize:45,
    color: '#7e58a0',
    fontStyle:'italic',
    elevation: 3, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.5,
 
  }, 
  imags:{
    zIndex:1,
    width: 340,
    height: 430,
   
   
    opacity:0.95,

  },
  snap:{
    position:'absolute',
    width:100,
    zIndex:3,
    top:28,
  
    height:100,
    borderRadius:10,
    opacity:0.6,
  },
  logi:{
    position:'relative',
    width:width<500?'31%':110,
    zIndex:3,
    top:-50,
    
    height:'20%',
    borderRadius:10,
    opacity:0.8,

  },
  res:{
    
    flex:1,
    justifyContent:'space-evenly',
    alignItems: 'center',
    
    width:'100%',
   
   
  },
  
  imares:{
  
    flex:4,
    justifyContent:'flex-end',
    alignItems: 'center',
    width:'100%',
    
  

  },
  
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
  


})


export default App
