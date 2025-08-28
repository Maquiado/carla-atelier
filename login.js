// Importações do Firebase
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Configuração do Firebase
const firebaseConfig = {
  apiKey: "AIzaSyDZk2crG5iOxm-RmpuuwQKeM4vwulsB8I4",
  authDomain: "carla-nascimento.firebaseapp.com",
  projectId: "carla-nascimento",
  storageBucket: "carla-nascimento.firebasestorage.app",
  messagingSenderId: "285749851422",
  appId: "1:285749851422:web:ff0d3cd14fa9d3c411050f",
  measurementId: "G-30C480N14D"
};

// Inicialização do Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// ✅ Aqui está a linha que estava faltando!
const auth = getAuth(app);

// Login
const form = document.getElementById("login-form");
const errorMessage = document.getElementById("error-message");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    await signInWithEmailAndPassword(auth, email, password);
    window.location.href = "painel.html";
  } catch (error) {
    errorMessage.textContent = "Erro ao fazer login: " + error.message;
  }
});
