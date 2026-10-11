import React, { useState, useEffect } from 'react';
import { AlertTriangle, MapPin, ShieldAlert } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function OutbreakBanner() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNearbyAlerts();
  }, []);

  const fetchNearbyAlerts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';
      
      const queryAlerts = async (lat, lon) => {
        let url = `${backendUrl}/api/asha/nearby-alerts?user_id=${user.id}&radius_km=50`;
        if (lat && lon) {
          url += `&latitude=${lat}&longitude=${lon}`;
        }
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'success' && Array.isArray(data.alerts)) {
            setAlerts(data.alerts);
          }
        }
        setLoading(false);
      };

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => queryAlerts(pos.coords.latitude, pos.coords.longitude),
          () => queryAlerts(null, null),
          { timeout: 5000 }
        );
      } else {
        queryAlerts(null, null);
      }
    } catch (err) {
      console.error('Error fetching nearby outbreak alerts:', err);
      setLoading(false);
    }
  };

  if (loading || !alerts || alerts.length === 0) {
    return null;
  }

  return (
    <div className="w-full mb-6 pointer-events-none select-none">
      <div className="bg-amber-50 border-2 border-amber-500 border-l-8 border-l-amber-600 rounded-xl p-4 shadow-sm">
        <div className="flex items-start space-x-3">
          <div className="bg-amber-100 text-amber-700 p-2 rounded-lg border border-amber-300 flex-shrink-0 mt-0.5">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              <span className="bg-amber-200 text-amber-900 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                OUTBREAK ADVISORY • WITHIN 50 KM
              </span>
              <span className="text-xs font-semibold text-amber-800">
                Jurisdiction Notice
              </span>
            </div>
            
            <h3 className="text-base font-bold text-amber-900 mt-1">
              Active Outbreak Detected in Nearby Jurisdiction
            </h3>

            <div className="mt-2.5 space-y-2">
              {alerts.slice(0, 3).map((a, idx) => (
                <div key={a.id || idx} className="bg-white/80 border border-amber-200 rounded-lg p-2.5 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-amber-600 flex-shrink-0"></span>
                    <span className="font-bold text-amber-950 text-sm">
                      {a.symptom} Outbreak at <span className="underline decoration-amber-400">{a.village_name}</span>
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-amber-800 flex items-center space-x-3">
                    <span className="flex items-center">
                      <MapPin className="w-3.5 h-3.5 mr-1 text-amber-600" />
                      ~{a.distance_km} km away
                    </span>
                    <span>Cases: {a.case_count}</span>
                    <span className="bg-amber-100 px-2 py-0.5 rounded text-amber-900 font-bold border border-amber-300">
                      {a.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-amber-800 italic mt-3">
              ℹ️ Informational bulletin for ASHA workers in this jurisdiction. Maintain enhanced symptom surveillance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
