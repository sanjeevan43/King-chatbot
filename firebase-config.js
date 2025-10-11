// Firebase Configuration - Load from backend
let firebaseConfig = {};

// Fetch config from backend to avoid hardcoded credentials
async function loadFirebaseConfig() {
    try {
        const response = await fetch('https://king-chatbot-backend.vercel.app/firebase/config');
        if (response.ok) {
            firebaseConfig = await response.json();
        }
    } catch (error) {
        console.error('Failed to load Firebase config:', error);
    }
}

// Initialize Firebase
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

// Export for use in other files
window.firebaseAuth = auth;
window.googleProvider = provider;
window.signInWithPopup = signInWithPopup;
window.signOut = signOut;