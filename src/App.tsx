/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { LiveMap } from './components/LiveMap';
import { TelemetryPanel } from './components/TelemetryPanel';
import { simulator } from './services/simulation';
import { telemetryService } from './services/telemetryService';
import { AssetTelemetry } from './types';
import { Trash2 } from 'lucide-react';

const ASSET_ID = 'SENTINEL-01';

export default function App() {
  const [telemetry, setTelemetry] = useState<AssetTelemetry | null>(null);
  const [isTracking, setIsTracking] = useState(true); // Default to Simulator
  const [isGPSEnabled, setIsGPSEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Listen to real-time updates from Firebase
  useEffect(() => {
    // Proactive Bootstrap: Ensure the asset exists in Firestore immediately
    const bootstrap = async () => {
      try {
        const initialData = simulator.getNextUpdate();
        await telemetryService.updateTelemetry(ASSET_ID, initialData);
      } catch (err) {
        console.error("Bootstrap failed:", err);
      }
    };
    bootstrap();

    const unsubscribe = telemetryService.subscribeToAsset(
      ASSET_ID, 
      (data) => {
        setTelemetry(data);
        setError(null);
      },
      (err) => {
        setError(`Unable to connect to Sentinel Network: ${err.message}`);
      }
    );

    return () => unsubscribe();
  }, []);

  // 2. Data Source Logic: GPS or Simulator
  useEffect(() => {
    if (!isTracking) return;

    let cleanup: () => void = () => {};

    if (isGPSEnabled) {
      // REAL TIME GPS MODE
      if (!navigator.geolocation) {
        setError("Geolocation is not supported by your browser");
        setIsGPSEnabled(false);
        return;
      }

      const watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude, speed, heading } = position.coords;
          telemetryService.updateTelemetry(ASSET_ID, {
            coordinate: { lat: latitude, lng: longitude },
            speed: speed ? speed * 3.6 : 0, // convert m/s to km/h
            heading: heading || 0,
            status: 'Online',
            name: 'Person 1 (GPS Live)',
            type: 'Person'
          }).catch(console.error);
        },
        (err) => {
          console.error("GPS Error:", err);
          setError(`GPS tracking failed: ${err.message}`);
          setIsGPSEnabled(false);
        },
        { enableHighAccuracy: true, maximumAge: 0 }
      );

      cleanup = () => navigator.geolocation.clearWatch(watchId);
    } else {
      // SIMULATOR MODE
      const interval = setInterval(() => {
        const nextData = simulator.getNextUpdate();
        telemetryService.updateTelemetry(ASSET_ID, nextData).catch(console.error);
      }, 2000);
      
      cleanup = () => clearInterval(interval);
    }

    return cleanup;
  }, [isTracking, isGPSEnabled]);

  const handleToggleTracking = () => {
    const nextTracking = !isTracking;
    setIsTracking(nextTracking);
    
    if (!nextTracking) {
      simulator.stop();
      telemetryService.updateTelemetry(ASSET_ID, { status: 'Offline' });
    } else {
      simulator.start();
    }
  };

  const handleToggleGPS = () => {
    setIsGPSEnabled(!isGPSEnabled);
    if (!isGPSEnabled) {
       // Stop simulator if switching to GPS
       simulator.stop();
    }
  };

  if (!telemetry) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-zinc-950 p-6 text-center">
        <div className="flex flex-col items-center gap-6 max-w-md">
          {!error ? (
            <>
              <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-zinc-500 font-mono text-sm tracking-widest animate-pulse uppercase">Connecting to Sentinel Network...</p>
            </>
          ) : (
            <>
              <div className="w-12 h-12 bg-red-500/10 border border-red-500/20 rounded-full flex items-center justify-center">
                <span className="text-red-500 text-xl font-bold">!</span>
              </div>
              <div className="space-y-2">
                <p className="text-zinc-100 font-semibold uppercase tracking-widest text-sm">Uplink Error</p>
                <p className="text-zinc-500 text-xs font-mono">{error}</p>
              </div>
              <button 
                onClick={() => window.location.reload()}
                className="px-6 py-2 bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-xl text-xs font-mono uppercase tracking-widest hover:bg-zinc-800 transition-colors"
              >
                Retry Uplink
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-screen w-full bg-white overflow-hidden font-sans selection:bg-orange-500/30 text-zinc-900">
      {/* Sidebar - Telemetry & Controls */}
      <aside className="w-full md:w-80 lg:w-96 h-1/2 md:h-full flex-shrink-0 z-10 transition-all flex flex-col border-r border-zinc-200">
        <TelemetryPanel 
          telemetry={telemetry} 
          isTracking={isTracking}
          onToggle={handleToggleTracking}
        />
        
        {/* Source Toggle Overlay in Sidebar */}
        <div className="p-6 bg-zinc-50 border-r border-zinc-200 border-t border-zinc-200">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between p-1 bg-white rounded-xl border border-zinc-200 shadow-sm">
              <button 
                onClick={() => { setIsGPSEnabled(false); setIsTracking(true); simulator.start(); }}
                className={`flex-1 py-3 text-[10px] font-mono uppercase tracking-widest rounded-lg transition-all ${isTracking && !isGPSEnabled ? 'bg-orange-600 text-white shadow-lg' : 'text-zinc-400 hover:text-zinc-600'}`}
              >
                Simulate
              </button>
              <button 
                onClick={() => { setIsGPSEnabled(true); setIsTracking(true); simulator.stop(); }}
                className={`flex-1 py-3 text-[10px] font-mono uppercase tracking-widest rounded-lg transition-all ${isGPSEnabled ? 'bg-orange-600 text-white shadow-lg' : 'text-zinc-400 hover:text-zinc-600'}`}
              >
                Real GPS
              </button>
            </div>
            
            <button 
              onClick={() => telemetryService.updateTelemetry(ASSET_ID, { history: [] })}
              className="w-full py-2 bg-white border border-zinc-200 text-zinc-500 rounded-xl text-[9px] font-mono uppercase tracking-widest hover:bg-zinc-50 transition-colors flex items-center justify-center gap-2"
            >
              <Trash2 className="w-3 h-3" /> Clear Trail History
            </button>
          </div>
          
          <div className="mt-4 text-center">
             {isGPSEnabled ? (
               <p className="text-[9px] text-orange-600 font-mono font-bold animate-pulse">LOCAL DEVICE GPS BROADCASTING</p>
             ) : (
               <p className="text-[9px] text-zinc-400 font-mono">INTERNAL DEMO SIMULATOR ACTIVE</p>
             )}
          </div>
        </div>
      </aside>

      {/* Main Map View */}
      <main className="flex-1 h-1/2 md:h-full relative overflow-hidden">
        <LiveMap telemetry={telemetry} />
      </main>
    </div>
  );
}
