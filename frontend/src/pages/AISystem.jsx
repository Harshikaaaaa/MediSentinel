import React, { useState, useEffect } from 'react';
import { Activity, Server, Cpu, Clock, CheckCircle2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function AISystem() {
  const { t } = useTranslation();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        // The ML API runs on port 8001 (based on docker-compose)
        // We'll replace the backend URL port 8000 with 8001
        const baseUrl = (import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000').replace('8000', '8001');
        const res = await fetch(`${baseUrl}/api/ai/status`);
        if (res.ok) {
          const data = await res.json();
          setStatus(data);
        }
      } catch (err) {
        console.error('Failed to fetch AI status', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
    
    // Poll every 30 seconds
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading AI Diagnostics...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center">
            <Cpu className="w-6 h-6 mr-3 text-blue-600" />
            AI Engine Diagnostics
          </h1>
          <p className="text-slate-500 mt-1">
            Real-time status of the MediSentinel Machine Learning pipeline.
          </p>
        </div>
        <div className={`px-4 py-2 rounded-full flex items-center font-medium ${status?.online ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
          {status?.online ? <CheckCircle2 className="w-5 h-5 mr-2" /> : <XCircle className="w-5 h-5 mr-2" />}
          {status?.online ? 'System Online' : 'System Offline'}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {(status?.classifiers || ['DBSCAN', 'K-Means', 'Isolation Forest']).map((classifier, idx) => (
          <div key={idx} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-slate-800 text-lg">{classifier}</h3>
                <p className="text-sm text-slate-500 mt-1">
                  {classifier === 'DBSCAN' && 'Spatial density clustering algorithm.'}
                  {classifier === 'K-Means' && 'Dynamic geographical grouping.'}
                  {classifier === 'Isolation Forest' && 'Anomaly & outlier detection.'}
                </p>
              </div>
              <div className={`w-3 h-3 rounded-full ${status?.online ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
            </div>
            <div className="mt-6 pt-6 border-t border-slate-100 flex items-center text-sm text-slate-600">
              <Server className="w-4 h-4 mr-2 text-slate-400" />
              Status: {status?.online ? 'Active' : 'Down'}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
          <Activity className="w-5 h-5 mr-2 text-blue-600" />
          Recent Pipeline Logs
        </h2>
        <div className="bg-slate-900 rounded-lg p-4 font-mono text-sm text-emerald-400 h-64 overflow-y-auto space-y-2">
          {!status && <div className="text-red-400">Unable to connect to AI Engine on port 8001.</div>}
          {status?.logs?.length === 0 && <div className="text-slate-500">Waiting for next scheduler tick...</div>}
          {status?.logs?.map((log, i) => (
            <div key={i}>{log}</div>
          ))}
        </div>
        {status?.last_runtime && (
          <div className="mt-4 flex items-center text-sm text-slate-500">
            <Clock className="w-4 h-4 mr-2" />
            Last Execution: {new Date(status.last_runtime).toLocaleString()}
          </div>
        )}
      </div>
    </div>
  );
}
