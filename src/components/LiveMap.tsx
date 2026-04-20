import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AssetTelemetry, AssetType } from '../types';
import { Locate, ShieldAlert, User, Dog, PawPrint, Package, MapPin } from 'lucide-react';

interface MapProps {
  telemetry: AssetTelemetry;
}

const TypeIconSmall = ({ type }: { type: AssetType }) => {
  switch (type) {
    case 'Person': return <User className="w-3 h-3" />;
    case 'Pet': return <Dog className="w-3 h-3" />;
    case 'Animal': return <PawPrint className="w-3 h-3" />;
    case 'Object': return <Package className="w-3 h-3" />;
    default: return <Package className="w-3 h-3" />;
  }
};

export const LiveMap: React.FC<MapProps> = ({ telemetry }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);
  const [address, setAddress] = useState<string>('Detecting location...');
  const [tileError, setTileError] = useState(false);

  // Address lookup (Nominatim)
  useEffect(() => {
    const fetchAddress = async () => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${telemetry.coordinate.lat}&lon=${telemetry.coordinate.lng}&format=json`);
        const data = await response.json();
        setAddress(data.display_name || 'Address unavailable');
      } catch (err) {
        console.error('Reverse Geocoding failed:', err);
      }
    };
    
    // Throttle address lookup
    const timeout = setTimeout(fetchAddress, 1000);
    return () => clearTimeout(timeout);
  }, [telemetry.coordinate.lat, telemetry.coordinate.lng]);

  useEffect(() => {
    if (!mapRef.current) return;

    // Initialize map
    leafletMap.current = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: false,
    }).setView([telemetry.coordinate.lat, telemetry.coordinate.lng], 15);

    // Map Tile Configuration
    const geolinkerKey = (process.env.VITE_GEOLINKER_API_KEY as string) || '';
    const isKeySet = geolinkerKey && geolinkerKey !== 'YOUR_GEOLINKER_API_KEY' && geolinkerKey.length > 5;
    
    // Official GeoLinker.tn Street Tiles
    const geolinkerUrl = `https://tiles.geolinker.tn/styles/streets-v11/{z}/{x}/{y}@2x.png?key=${geolinkerKey}`;
    const osmUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    console.log('Attemping GeoLinker.tn Uplink...', { hasKey: isKeySet });

    const tiles = L.tileLayer(isKeySet ? geolinkerUrl : osmUrl, {
      maxZoom: 19,
      attribution: '&copy; GeoLinker.tn | OpenStreetMap contributors'
    }).addTo(leafletMap.current);

    tiles.on('tileerror', () => {
      console.warn('Map Tile Error: Falling back to OpenStreetMap Standard');
      setTileError(true);
      tiles.setUrl(osmUrl);
    });

    // Custom Icon (Modern GPS Marker)
    const customIcon = L.divIcon({
      className: 'custom-div-icon',
      html: `
        <div class="relative flex items-center justify-center">
          <div class="absolute w-12 h-12 bg-orange-500/20 rounded-full animate-ping"></div>
          <div class="w-8 h-8 bg-white border-4 border-orange-600 rounded-full shadow-xl flex items-center justify-center">
            <div class="w-2 h-2 bg-orange-600 rounded-full"></div>
          </div>
        </div>
      `,
      iconSize: [48, 48],
      iconAnchor: [24, 24],
    });

    markerRef.current = L.marker([telemetry.coordinate.lat, telemetry.coordinate.lng], {
      icon: customIcon,
    }).addTo(leafletMap.current);

    polylineRef.current = L.polyline([], {
      color: '#ea580c',
      weight: 5,
      opacity: 0.7,
      lineJoin: 'round'
    }).addTo(leafletMap.current);

    // Initial sync
    markerRef.current.setLatLng([telemetry.coordinate.lat, telemetry.coordinate.lng]);

    return () => {
      leafletMap.current?.remove();
    };
  }, []);

  useEffect(() => {
    if (leafletMap.current && markerRef.current && polylineRef.current) {
      const { lat, lng } = telemetry.coordinate;
      
      markerRef.current.setLatLng([lat, lng]);
      polylineRef.current.setLatLngs(telemetry.history.map(c => [c.lat, c.lng]));
      
      // Auto-follow
      leafletMap.current.panTo([lat, lng], { animate: true, duration: 1 });
    }
  }, [telemetry]);

  const recenter = () => {
    leafletMap.current?.setView([telemetry.coordinate.lat, telemetry.coordinate.lng], 16, { animate: true });
  };

  return (
    <div className="w-full h-full relative">
      <div ref={mapRef} className="w-full h-full min-h-[400px] z-0 bg-zinc-100" />
      
      {/* Overlays */}
      <div className="absolute top-6 left-6 right-6 z-10 pointer-events-none space-y-4">
        {/* Address Banner */}
        <div className="max-w-xl bg-white/90 backdrop-blur-md border border-zinc-200 p-4 rounded-2xl shadow-xl pointer-events-auto transition-all hover:scale-[1.01]">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-orange-600 rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-orange-200">
               <MapPin className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
               <div className="flex items-center gap-2 mb-1">
                 <p className="text-[10px] font-bold text-orange-600 uppercase tracking-widest flex items-center gap-1.5">
                   <TypeIconSmall type={telemetry.type} />
                   {telemetry.type} Tracking
                 </p>
                 <div className="flex items-center gap-1 bg-green-500/10 px-1.5 rounded text-[8px] text-green-600 font-bold border border-green-500/20 animate-pulse">
                   <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                   SYNCED
                 </div>
               </div>
               <p className="text-sm font-semibold text-zinc-900 truncate leading-tight">{address}</p>
               <p className="text-[10px] font-mono text-zinc-500 mt-1">{telemetry.coordinate.lat.toFixed(6)}, {telemetry.coordinate.lng.toFixed(6)} — {telemetry.lastUpdated}</p>
            </div>
            <button 
              onClick={recenter}
              className="w-10 h-10 bg-zinc-100 hover:bg-zinc-200 text-zinc-600 rounded-xl flex items-center justify-center transition-colors shadow-sm"
            >
              <Locate className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tile Warning */}
        {tileError && (
          <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full text-[10px] text-amber-700 font-bold uppercase tracking-wider backdrop-blur-sm pointer-events-auto">
            <ShieldAlert className="w-3.5 h-3.5" />
            Provider Unreachable: Using Backup Tiles
          </div>
        )}
      </div>

      {/* Floating Zoom Controls */}
      <div className="absolute bottom-6 right-6 z-10 flex flex-col gap-2">
        <button 
          onClick={() => leafletMap.current?.zoomIn()}
          className="w-12 h-12 bg-white border border-zinc-200 text-zinc-900 font-bold text-xl rounded-2xl flex items-center justify-center shadow-2xl hover:bg-zinc-50 transition-colors"
        >
          +
        </button>
        <button 
          onClick={() => leafletMap.current?.zoomOut()}
          className="w-12 h-12 bg-white border border-zinc-200 text-zinc-900 font-bold text-xl rounded-2xl flex items-center justify-center shadow-2xl hover:bg-zinc-50 transition-colors"
        >
          -
        </button>
      </div>
    </div>
  );
};
