import { initializeApp } from 'firebase/app';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Connectivity Test
async function testConnection() {
  try {
    // Try to reach the server to verify the database configuration
    await getDocFromServer(doc(db, '_connection_test', 'test'));
    console.log('Firebase connection established successfully.');
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase Client is Offline. Check network or firewall.');
    } else {
      console.error('Firebase Connection Error:', error);
    }
  }
}
testConnection();
