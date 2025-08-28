// firebase-init.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyDZk2crG5iOxm-RmpuuwQKeM4vwulsB8I4",
  authDomain: "carla-nascimento.firebaseapp.com",
  projectId: "carla-nascimento",
  storageBucket: "carla-nascimento.firebasestorage.app",
  messagingSenderId: "285749851422",
  appId: "1:285749851422:web:ff0d3cd14fa9d3c411050f",
  measurementId: "G-30C480N14D"
};

// Inicializa o Firebase app
const app = initializeApp(firebaseConfig);

// Exporta instâncias para usar nas outras páginas
export const db = getFirestore(app);
export const auth = getAuth(app);
