import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { Map as MapIcon, AlertTriangle, Activity } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useTranslation } from 'react-i18next';
import 'leaflet/dist/leaflet.css';

function MapController({ villages }) {
  const map = useMap();
  useEffect(() => {
    if (!villages || villages.length === 0) return;
    const valid = villages.filter(v => v.latitude && v.longitude);
    if (valid.length === 1) {
      map.setView([valid[0].latitude, valid[0].longitude], 12);
    } else if (valid.length > 1) {
      const bounds = valid.map(v => [v.latitude, v.longitude]);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 10 });
    }
  }, [villages, map]);
  return null;
}

export default function Dashboard({ role, userId, assignedPincodes }) {
  const { t } = useTranslation();
  const [villages, setVillages] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [showRaiseAlert, setShowRaiseAlert] = useState(false);
  const [newAlertVillage, setNewAlertVillage] = useState('');
  const [newAlertSymptom, setNewAlertSymptom] = useState('');
  const [activities, setActivities] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';
        const urlParams = userId ? `?user_id=${userId}` : '';
        const [vRes, aRes, actRes] = await Promise.all([
          fetch(`${baseUrl}/api/villages${urlParams}`),
          fetch(`${baseUrl}/api/alerts${urlParams}`),
          fetch(`${baseUrl}/api/activity/recent${urlParams}`)
        ]);
        
        const [vData, aData, actData] = await Promise.all([
          vRes.json(), aRes.json(), actRes.json()
        ]);
        
        if (vData.status === 'success') setVillages(vData.data);
        if (aData.status === 'success') setAlerts(aData.data);
        if (actData.status === 'success') setActivities(actData.data);
      } catch (err) {
        console.error('Failed to fetch dashboard data', err);
      }
    };
    fetchData();
  }, [userId]);

  const getVillageMarkerStyle = (villageAlerts, userId) => {
    if (villageAlerts.length === 0) return { color: '#10b981', fillColor: '#10b981', fillOpacity: 0.7 };
    
    const hasHigh = villageAlerts.some(a => a.status === 'High');
    const hasLow = villageAlerts.some(a => a.status === 'Low');
    const hasWarning = villageAlerts.some(a => a.status === 'Warning');
    const hasManual = villageAlerts.some(a => a.status === 'Active');
    const hasMyManual = villageAlerts.some(a => a.status === 'Active' && a.created_by === userId);
    
    // Default to green
    let color = 'green';
    let fillOpacity = 0;
    
    if (hasHigh) {
      color = 'red';
      fillOpacity = 0.7;
    } else if (hasMyManual) {
      color = 'red';
      fillOpacity = 0.7;
    } else if (hasManual) {
      color = 'red';
      fillOpacity = 0;
    } else if (hasLow) {
      color = 'orange';
      fillOpacity = 0.7;
    } else if (hasWarning) {
      color = 'orange';
      fillOpacity = 0;
    }
    
    return { color, fillColor: color, fillOpacity };
  };

  const translateSymptom = (symStr) => {
    if (!symStr) return '';
    return symStr.split(', ').map(sym => {
      return sym.split(' - ').map((s, idx) => {
        const key = s.replace(/\s/g, '_').replace(/\//g, '_').toLowerCase();
        return idx === 0 ? t(`sym_${key}`, s) : t(`sub_${key}`, s);
      }).join(' - ');
    }).join(', ');
  };

  const handleRaiseAlert = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'}/api/alerts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          village_id: parseInt(newAlertVillage),
          symptom: newAlertSymptom,
          case_count: 1,
          status: 'Active',
          created_by: userId
        })
      });
      if (res.ok) {
        alert('Alert raised successfully');
        setShowRaiseAlert(false);
        // Refresh alerts
        const aRes = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'}/api/alerts?user_id=${userId}`);
        const aData = await aRes.json();
        if (aData.status === 'success') setAlerts(aData.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAlert = async (alertId) => {
    if (!window.confirm('Are you sure you want to delete this alert?')) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'}/api/alerts/${alertId}?user_id=${userId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setAlerts(alerts.filter(a => a.id !== alertId));
      } else {
        const data = await res.json();
        alert(data.detail || 'Failed to delete alert');
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {role === 'Doctor' && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-2 flex items-center shadow-sm">
          <MapIcon className="text-blue-500 w-6 h-6 mr-3" />
          <div>
             <h3 className="text-blue-800 font-semibold text-sm">Monitoring Areas (Pincodes)</h3>
             <p className="text-blue-600 text-xs mt-1">
               {assignedPincodes || 'Loading assigned zones or no zones assigned yet.'}
             </p>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Heatmap Area */}
      <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center space-x-3 bg-slate-50/50">
          <div className="bg-blue-100 p-2 rounded-lg">
            <MapIcon className="h-5 w-5 text-blue-700" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-800">{t('heatmap', 'Disease Heatmap')}</h2>
            <p className="text-sm text-slate-500">{t('realtime_clustering', 'Real-time symptom clustering and outbreak detection')}</p>
          </div>
        </div>
        <div className="h-[600px] w-full z-0 bg-slate-100 relative">
          <MapContainer center={[20.5937, 78.9629]} zoom={5} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapController villages={villages} />
            {villages.map((v) => {
              const villageAlerts = alerts.filter(a => a.village_id === v.id);
              return (
                <CircleMarker
                  key={v.id}
                  center={[v.latitude, v.longitude]}
                  pathOptions={getVillageMarkerStyle(villageAlerts, userId)}
                  radius={12}
                >
                  <Popup>
                    <div className="p-2">
                      <strong className="block mb-2 text-base">{v.name}, {v.district}</strong>
                      {villageAlerts.length > 0 ? (
                        <div className="text-sm text-red-600 font-medium bg-red-50 p-2 rounded">
                          {villageAlerts.map(a => (
                            <div key={a.id} className="flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              {translateSymptom(a.symptom)}: {a.case_count} cases
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-emerald-600 font-medium">{t('no_active_alerts', 'No active alerts')}</div>
                      )}
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>
      </div>

      {/* Alerts Panel */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-col h-[680px]">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <div className="bg-red-100 p-2 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-red-700" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">
                {role === 'Doctor' ? 'Regional Outbreak Radar (250 km)' : t('active_alerts', 'Active Alerts')} ({alerts.length})
              </h2>
              <p className="text-xs text-emerald-600 font-medium">AI systems online: 3</p>
            </div>
          </div>
          {['Doctor', 'Admin'].includes(role) && (
            <button onClick={() => setShowRaiseAlert(!showRaiseAlert)} className="text-xs bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-700 font-medium">
              + Raise Alert
            </button>
          )}
        </div>

        {showRaiseAlert && (
          <form onSubmit={handleRaiseAlert} className="mb-4 p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Select Village</label>
              <select required value={newAlertVillage} onChange={e => setNewAlertVillage(e.target.value)} className="w-full text-sm border-slate-300 rounded-md py-1.5">
                <option value="">-- Select Location --</option>
                {villages.map(v => <option key={v.id} value={v.id}>{v.name}, {v.district}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Symptom/Disease</label>
              <input required type="text" value={newAlertSymptom} onChange={e => setNewAlertSymptom(e.target.value)} className="w-full text-sm border-slate-300 rounded-md py-1.5" placeholder="e.g. Dengue" />
            </div>
            <div className="flex space-x-2 pt-1">
              <button type="submit" className="flex-1 bg-red-600 text-white text-xs py-2 rounded-md font-medium hover:bg-red-700">Submit Alert</button>
              <button type="button" onClick={() => setShowRaiseAlert(false)} className="flex-1 bg-slate-200 text-slate-700 text-xs py-2 rounded-md font-medium hover:bg-slate-300">Cancel</button>
            </div>
          </form>
        )}
        
        <div className="flex-1 overflow-y-auto pr-2 space-y-4">
          {alerts.length === 0 ? (
            <div className="text-center text-slate-500 py-10">
              {t('no_active_outbreaks', 'No active outbreaks detected.')}
            </div>
          ) : (
            alerts.map(alert => {
              const v = alert.villages || villages.find(v => v.id === alert.village_id);
              const villageName = alert.villages?.name || v?.name || t('unknown_village', 'Unknown Village');
              const districtName = alert.villages?.district || v?.district || '';
              return (
                <div key={alert.id} className="bg-red-50/50 border border-red-100 p-4 rounded-xl">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        {translateSymptom(alert.symptom)}
                      </span>
                      {alert.is_jurisdiction ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-700">
                          {t('my_jurisdiction', 'Your Jurisdiction')}
                        </span>
                      ) : alert.distance_km != null ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-100 text-amber-800">
                          ~{alert.distance_km} km (Regional)
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs text-slate-500">
                      {new Date(alert.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-800">
                    {villageName}
                    {districtName && <span className="text-xs font-normal text-slate-500 ml-2">({districtName})</span>}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    {t('threshold_breached', 'Threshold breached')}: <strong>{alert.case_count} {t('cases', 'cases')}</strong> {t('cases_reported_7_days', 'reported in 7 days')}.
                  </p>
                  <div className="mt-3 flex gap-4">
                    {['Doctor', 'Admin'].includes(role) && (
                      <button className="text-sm text-blue-600 font-medium hover:text-blue-800 transition-colors">
                        {t('acknowledge', 'Acknowledge')} &rarr;
                      </button>
                    )}
                    {(role === 'Admin' || (role === 'Doctor' && alert.created_by === userId)) && (
                      <button onClick={() => handleDeleteAlert(alert.id)} className="text-sm text-red-600 font-medium hover:text-red-800 transition-colors">
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
      </div>

      {/* Recent Activity Panel */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center space-x-3 bg-slate-50/50">
          <div className="bg-purple-100 p-2 rounded-lg">
            <Activity className="h-5 w-5 text-purple-700" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-800">{t('recent_activity_log', 'Recent Activity Log')}</h2>
            <p className="text-sm text-slate-500">{t('latest_symptoms_network', 'Latest symptoms reported across the network')}</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-4 font-medium">{t('time', 'Time')}</th>
                <th className="px-6 py-4 font-medium">{t('reporter', 'Reporter')}</th>
                <th className="px-6 py-4 font-medium">{t('location', 'Location')}</th>
                <th className="px-6 py-4 font-medium">{t('patient', 'Patient')}</th>
                <th className="px-6 py-4 font-medium">{t('symptom_col', 'Symptom')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activities.length === 0 ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-slate-500">{t('no_recent_activity', 'No recent activity found.')}</td></tr>
              ) : (
                activities.map(act => (
                  <tr key={act.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">{new Date(act.created_at).toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{act.users?.full_name || t('deleted_user', 'Deleted User')}</div>
                      <div className="text-xs text-slate-500">{act.users?.role || t('deleted_account', 'Deleted Account')}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{act.villages?.name || t('unknown', 'Unknown')}</div>
                      <div className="text-xs text-slate-500">{act.villages?.district}, {act.villages?.state}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">
                        {act.patients?.name ? act.patients.name : 'Unknown Patient'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {act.age_group} • {t(`gender_${act.gender?.toLowerCase()}`, act.gender)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        {translateSymptom(act.symptom)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Updated by Harshika
