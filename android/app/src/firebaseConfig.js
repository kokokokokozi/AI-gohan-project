// firebaseConfig.js

// 必要な機能をインポート
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore"; // ← Firestoreを使うならこれが必要！

// Firebaseの設定（そのままでOK）
const firebaseConfig = {
  apiKey: "AIzaSyAjYItJz5kK5ulESG0cfvUp_6C1ViGmTY0",
  authDomain: "ai-gohan-project-9688c.firebaseapp.com",
  projectId: "ai-gohan-project-9688c",
  storageBucket: "ai-gohan-project-9688c.firebasestorage.app",
  messagingSenderId: "546837225213",
  appId: "1:546837225213:web:650e585c39f1748610e894",
  measurementId: "G-6H3P33NPR7"
};

// Firebaseを初期化
const app = initializeApp(firebaseConfig);

// Analytics（今は使わないならコメントアウトしてもOK）
const analytics = getAnalytics(app);

// Firestoreを初期化
const db = getFirestore(app); // ← これでDBを使えるようになる！

// Firestoreを他ファイルでも使えるようにexport
export { db };
