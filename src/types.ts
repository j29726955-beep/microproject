export interface Coordinate {
  lat: number;
  lng: number;
}

export type AssetType = 'Person' | 'Pet' | 'Animal' | 'Object';

export interface AssetTelemetry {
  id: string;
  name: string;
  type: AssetType;
  status: 'Online' | 'Offline';
  coordinate: Coordinate;
  speed: number; // km/h
  heading: number; // degrees
  lastUpdated: string;
  history: Coordinate[];
}
