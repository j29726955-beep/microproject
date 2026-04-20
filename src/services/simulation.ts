import { AssetTelemetry, Coordinate } from '../types';

// A sample path in Tunis, Tunisia
const PATH_POINTS: Coordinate[] = [
  { lat: 36.8065, lng: 10.1815 }, // Avenue Bourguiba
  { lat: 36.8188, lng: 10.1659 }, // Belvedere Park
  { lat: 36.8340, lng: 10.1830 }, // Ariana
  { lat: 36.8480, lng: 10.1970 }, // Tunis Marine
  { lat: 36.8530, lng: 10.2080 }, // Lac 1
  { lat: 36.8580, lng: 10.2250 }, // Lac 2
  { lat: 36.8650, lng: 10.2500 }, // La Goulette
  { lat: 36.8750, lng: 10.3100 }, // Carthage
  { lat: 36.8850, lng: 10.3400 }, // Sidi Bou Said
  { lat: 36.8065, lng: 10.1815 }, // Return
];

export class AssetSimulator {
  private currentIndex = 0;
  private history: Coordinate[] = [];
  private isTracking = true;

  constructor(private assetId: string = 'SENTINEL-01', private assetName: string = 'Person 1') {}

  start() {
    this.isTracking = true;
  }

  stop() {
    this.isTracking = false;
  }

  getNextUpdate(): AssetTelemetry {
    if (this.isTracking) {
      this.currentIndex = (this.currentIndex + 1) % PATH_POINTS.length;
    }

    const coordinate = PATH_POINTS[this.currentIndex];
    
    // Add jitter
    const jitteredCoord = {
      lat: coordinate.lat + (Math.random() - 0.5) * 0.0005,
      lng: coordinate.lng + (Math.random() - 0.5) * 0.0005,
    };

    if (this.isTracking) {
      this.history.push(jitteredCoord);
      if (this.history.length > 50) this.history.shift();
    }

    return {
      id: this.assetId,
      name: this.assetName,
      type: 'Person',
      status: this.isTracking ? 'Online' : 'Offline',
      coordinate: jitteredCoord,
      speed: this.isTracking ? 25 + Math.random() * 15 : 0,
      heading: Math.random() * 360,
      lastUpdated: new Date().toLocaleTimeString(),
      history: [...this.history],
    };
  }
}

export const simulator = new AssetSimulator();
