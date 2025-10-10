# Firebase Authentication Setup Instructions

## 1. Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or select existing one
3. Enable Google Analytics (optional)
4. Go to "Authentication" → "Get started"
5. Click "Sign-in method" tab
6. Enable "Google" provider
7. Add your domain to authorized domains

## 2. Get Firebase Config

1. Go to Project Settings (gear icon)
2. Scroll to "Your apps" section
3. Click "Web" icon to add web app
4. Register app with a nickname
5. Copy the firebaseConfig object

## 3. Update Config in Files

Replace the firebaseConfig object in these files:

- `index.html`
- `login.html` 
- `register.html`

Replace these values:
- `YOUR_API_KEY`
- `YOUR_PROJECT_ID` 
- `YOUR_SENDER_ID`
- `YOUR_APP_ID`

## 4. Test Firebase Authentication

1. Open your website
2. Click "Sign in with Google" button
3. Complete Firebase OAuth flow
4. User will be redirected to chat.html with profile data stored

## Security Notes

- API keys are safe to expose in client-side code
- Configure security rules in Firebase Console
- Use Firebase Auth tokens for backend validation