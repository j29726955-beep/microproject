import { 
  collection, 
  doc, 
  onSnapshot, 
  setDoc, 
  updateDoc, 
  arrayUnion,
  getDoc
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AssetTelemetry, Coordinate } from '../types';

const ASSETS_COLLECTION = 'assets';

export const telemetryService = {
  /**
   * Subscribe to live updates for a specific asset
   */
  subscribeToAsset(assetId: string, callback: (asset: AssetTelemetry) => void, onError?: (error: any) => void) {
    const assetRef = doc(db, ASSETS_COLLECTION, assetId);
    return onSnapshot(assetRef, {
      next: (snapshot) => {
        if (snapshot.exists()) {
          callback(snapshot.data() as AssetTelemetry);
        } else {
          console.warn(`Asset ${assetId} does not exist in database yet.`);
        }
      },
      error: (err) => {
        console.error(`Subscription error for ${assetId}:`, err);
        if (onError) onError(err);
      }
    });
  },

  /**
   * Update asset telemetry in Firestore
   */
  async updateTelemetry(assetId: string, data: Partial<AssetTelemetry>) {
    try {
      const assetRef = doc(db, ASSETS_COLLECTION, assetId);
      
      // Use set with merge: true to simplify initialization
      const updatePayload: any = {
        ...data,
        lastUpdated: new Date().toLocaleTimeString(),
      };

      if (data.coordinate) {
        updatePayload.history = arrayUnion(data.coordinate);
      }

      await setDoc(assetRef, updatePayload, { merge: true });
    } catch (error) {
      console.error('Failed to update telemetry:', error);
      throw error;
    }
  }
};
