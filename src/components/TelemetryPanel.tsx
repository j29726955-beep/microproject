import React from 'react';
import { 
  Activity, 
  MapPin, 
  Navigation, 
  Clock, 
  Ban, 
  Play, 
  History,
  User,
  Dog,
  PawPrint,
  Package 
} from 'lucide-react';
import { AssetTelemetry, AssetType } from '../types';
import { motion } from 'motion/react';

interface TelemetryPanelProps {
  telemetry: AssetTelemetry;
  isTracking: boolean;
  onToggle: () => void;
}

const TypeIcon = ({ type }: { type: AssetType }) => {
  switch (type) {
    case 'Person': return <User className="w-4 h-4" />;
    case 'Pet': return <Dog className="w-4 h-4" />;
    case 'Animal': return <PawPrint className="w-4 h-4" />;
    case 'Object': return <Package className="w-4 h-4" />;
    default: return <Package className="w-4 h-4" />;
  }
};

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({ telemetry, isTracking, onToggle }) => {
  return (
    <div className="flex flex-col h-full bg-white p-6 overflow-y-auto">
      <div className="mb-10">
        <div className="flex items-center gap-3 mb-2">
          <Activity className="w-5 h-5 text-orange-600" />
          <h1 className="text-xl font-bold text-zinc-900 tracking-tight">Sentinel Track</h1>
        </div>
        <p className="text-zinc-500 text-xs font-mono uppercase tracking-widest">Asset Monitoring System</p>
      </div>

      <div className="space-y-8 flex-1">
        {/* Status Card */}
        <section>
          <h2 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-4">Device Status</h2>
          <div className="bg-white border border-zinc-200 rounded-2xl p-5 relative overflow-hidden shadow-sm">
             <div className={`absolute top-0 left-0 w-1 h-full ${telemetry.status === 'Online' ? 'bg-green-500' : 'bg-red-500'}`} />
             <div className="flex justify-between items-start mb-4">
               <div>
                 <div className="flex items-center gap-2 mb-1">
                    <span className="p-1 px-1.5 bg-zinc-100 rounded text-zinc-600 flex items-center justify-center">
                      <TypeIcon type={telemetry.type} />
                    </span>
                    <p className="text-zinc-900 font-semibold">{telemetry.name}</p>
                 </div>
                 <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-tighter">{telemetry.id} • {telemetry.type}</p>
               </div>
               <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                 telemetry.status === 'Online' ? 'bg-green-500/10 text-green-600 border border-green-500/20' : 'bg-red-500/10 text-red-600 border border-red-500/20'
               }`}>
                 {telemetry.status}
               </span>
             </div>
             <div className="flex items-center gap-3 text-zinc-500">
               <Clock className="w-4 h-4" />
               <span className="text-xs font-mono">{telemetry.lastUpdated}</span>
             </div>
          </div>
        </section>

        {/* Live Metrics */}
        <section className="grid grid-cols-1 gap-4">
          <h2 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest mb-1">Live Telemetry</h2>
          
          <div className="space-y-4">
             <MetricBox 
                icon={<MapPin className="w-4 h-4 text-orange-600" />}
                label="Latitude"
                value={telemetry.coordinate.lat.toFixed(6)}
             />
             <MetricBox 
                icon={<MapPin className="w-4 h-4 text-orange-600" />}
                label="Longitude"
                value={telemetry.coordinate.lng.toFixed(6)}
             />
             <MetricBox 
                icon={<Navigation className="w-4 h-4 text-orange-600" />}
                label="Current Speed"
                suffix="km/h"
                value={telemetry.speed.toFixed(1)}
             />
          </div>
        </section>

        {/* History Trace */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">Breadcrumb Trail</h2>
            <div className="flex items-center gap-1">
              <History className="w-3 h-3 text-zinc-400" />
              <span className="text-[10px] font-mono text-zinc-400">{telemetry.history.length}/50</span>
            </div>
          </div>
          <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
            {telemetry.history.slice().reverse().map((pos, idx) => (
              <div key={idx} className="flex justify-between text-[10px] font-mono text-zinc-500 py-1 border-b border-zinc-100 last:border-0">
                <span>{pos.lat.toFixed(4)}, {pos.lng.toFixed(4)}</span>
                <span className="text-zinc-400">-{idx * 2}s</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-10 pt-6 border-t border-zinc-100">
        <button 
          onClick={onToggle}
          className={`w-full py-4 rounded-2xl flex items-center justify-center gap-3 font-semibold transition-all ${
            isTracking 
            ? 'bg-zinc-100 border border-zinc-200 text-red-600 hover:bg-zinc-200' 
            : 'bg-orange-600 text-white hover:bg-orange-700 shadow-lg shadow-orange-200'
          }`}
        >
          {isTracking ? (
            <><Ban className="w-5 h-5" /> Stop Tracking</>
          ) : (
            <><Play className="w-5 h-5" /> Resume Tracking</>
          )}
        </button>
      </div>
    </div>
  );
};

const MetricBox = ({ icon, label, value, suffix }: { icon: React.ReactNode, label: string, value: string, suffix?: string }) => (
  <div className="flex items-center justify-between p-3 bg-zinc-50 border border-zinc-100 rounded-xl">
    <div className="flex items-center gap-3">
      {icon}
      <span className="text-xs text-zinc-600 font-medium">{label}</span>
    </div>
    <div className="flex items-baseline gap-1">
      <span className="text-sm font-mono text-zinc-900">{value}</span>
      {suffix && <span className="text-[10px] text-zinc-400 uppercase font-bold">{suffix}</span>}
    </div>
  </div>
);
