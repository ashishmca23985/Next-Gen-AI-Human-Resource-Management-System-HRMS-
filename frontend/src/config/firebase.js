import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyC8sYGxwjF7VUUIpN8Z2_NLkiRMXsp8vr4",
  authDomain: "nextgen-ai-hrms.firebaseapp.com",
  projectId: "nextgen-ai-hrms",
  storageBucket: "nextgen-ai-hrms.firebasestorage.app",
  messagingSenderId: "42310074237",
  appId: "1:42310074237:web:96c1f58658229ef6e75614"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const storage = getStorage(app);

export default app;