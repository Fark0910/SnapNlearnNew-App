# SnapNLearn 📱

An intelligent learning companion built with Expo React Native that helps you organize and understand your learning materials (screenshots) through AI-powered summarization.

## 🚀 Features

### Core Functionality
- **Smart Screenshot Organization**: Capture and group screenshots while learning under organized cards
- **AI-Powered Summarization**: Get instant AI summaries of your learning content on the spot
- **Efficient Caching**: Optimized caching system for smooth performance and offline access
- **Cross-Platform**: Built with Expo React Native for iOS and Android

### Tech Stack
- **Frontend**: Expo React Native with TypeScript
- **Backend**: Supabase (Database & Storage)  
- **Authentication**: Firebase Auth
- **Storage**: Firebase Storage & Supabase Storage
- **AI Integration**: Custom API for content summarization(created using nexios)

## 🛠️ Setup & Installation

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Expo CLI
- iOS Simulator (for iOS development) or Android Studio (for Android development) or Expo go app 

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd temp_new_project
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   Create a `.env` file in the root directory with the following variables:
   ```env
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_firebase_app_id
   VITE_FIREBASE_MEASUREMENT_ID=your_firebase_measurement_id
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_KEY=your_supabase_anon_key
   CREATOR_API_URL=your_ai_api_endpoint
   ```

4. **Start the development server**
   ```bash
   npm start
   ```

5. **Run on device/emulator**
   ```bash
   # For iOS
   npm run ios

   # For Android
   npm run android

   # For Web
   npm run web
   ```

## 📱 Usage

1. **Sign Up/Login**: Create an account using Firebase Authentication
2. **Capture Screenshots**: Take screenshots of learning materials
3. **Organize in Cards**: Group related screenshots under topic cards
4. **Get AI Summaries**: Ask the AI to summarize content instantly
5. **Offline Access**: Cached content works offline

## 🏗️ Project Structure

```
temp_new_project/
├── app/                    # Main app screens
│   ├── _layout.tsx        # Root layout
│   ├── index.tsx          # Login/Signup screen
│   ├── home.tsx           # Main dashboard
│   └── store.tsx          # Learning cards management
├── components/            # Reusable components
├── firebase_set/          # Firebase configuration
├── supabase_set/          # Supabase configuration
├── utils/                 # Utility functions
├── assets/                # Images, fonts, videos
├── app.config.ts          # Expo configuration
├── app.json              # App manifest
└── package.json          # Dependencies
```

## 🔧 Configuration

### Firebase Setup
1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
2. Enable Authentication and Firestore
3. Add your web app and copy the config values

### Supabase Setup
1. Create a Supabase project at [Supabase](https://supabase.com/)
2. Get your project URL and anon key from the API settings
3. Configure storage buckets for image uploads

### AI API Setup
- Set up your custom AI summarization API endpoint
- Update the `CREATOR_API_URL` in your environment variables

## 🚧 Development Status

This project is actively under development. Current features are functional, with additional features planned for future releases.

## 📄 License

This project is private and for personal use.

## 🤝 Contributing

This is a personal project, but feel free to fork and modify for your own use.
