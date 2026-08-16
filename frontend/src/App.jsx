import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle, Map, FileText, Globe } from 'lucide-react';

const MOCK_VILLAGES = [
  { id: 1, name: 'Palampur', lat: 32.1109, lng: 76.5363, risk: 0.8, active_alerts: ['Fever', 'Cough'] },
  { id: 2, name: 'Bhakra', lat: 31.3963, lng: 76.4357, risk: 0.2, active_alerts: [] },
  { id: 3, name: 'Nako', lat: 31.8814, lng: 78.6276, risk: 0.5, active_alerts: ['Diarrhea'] },
  { id: 4, name: 'Dharamshala', lat: 32.2190, lng: 76.3234, risk: 0.6, active_alerts: ['Fever'] },
  { id: 5, name: 'Manali', lat: 32.2396, lng: 77.1887, risk: 0.3, active_alerts: [] },
  { id: 6, name: 'Shimla', lat: 31.1048, lng: 77.1734, risk: 0.1, active_alerts: [] },
];

function App() {
  const { t, i18n } = useTranslation();
  const [selectedLang, setSelectedLang] = useState('en');

  const handleLangChange = (e) => {
    const lang = e.target.value;
    setSelectedLang(lang);
    i18n.changeLanguage(lang);
  };

  const getColor = (risk) => {
    if (risk > 0.7) return 'red';
    if (risk > 0.4) return 'orange';
    return 'green';
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b px-6 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-2 text-blue-600">
          <AlertTriangle className="h-6 w-6" />
          <h1 className="text-xl font-bold tracking-tight">{t('title')}</h1>
        </div>
        <div className="flex items-center space-x-2">
          <Globe className="h-5 w-5 text-gray-500" />
          <select
            value={selectedLang}
            onChange={handleLangChange}
            className="border-gray-300 rounded-md shadow-sm text-sm p-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="ta">தமிழ்</option>
            <option value="te">తెలుగు</option>
          </select>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Left Column - Map */}
          <div className="flex-1 bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex items-center space-x-2">
              <Map className="h-5 w-5 text-gray-600" />
              <h2 className="text-lg font-semibold text-gray-800">{t('heatmap')}</h2>
            </div>
            <div className="h-[600px] w-full z-0">
              <MapContainer center={[31.8, 76.5]} zoom={7} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {MOCK_VILLAGES.map((v) => (
                  <CircleMarker
                    key={v.id}
                    center={[v.lat, v.lng]}
                    pathOptions={{ color: getColor(v.risk), fillColor: getColor(v.risk), fillOpacity: 0.6 }}
                    radius={12}
                  >
                    <Popup>
                      <div className="p-1">
                        <strong className="block mb-1">{v.name}</strong>
                        <p className="text-sm mb-1">Risk Score: {v.risk}</p>
                        {v.active_alerts.length > 0 && (
                          <div className="text-xs text-red-600 font-semibold">
                            Alerts: {v.active_alerts.join(', ')}
                          </div>
                        )}
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
              </MapContainer>
            </div>
          </div>

          {/* Right Column - Report Form */}
          <div className="w-full lg:w-96">
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <div className="flex items-center space-x-2 mb-6">
                <FileText className="h-5 w-5 text-gray-600" />
                <h2 className="text-lg font-semibold text-gray-800">{t('report_symptom')}</h2>
              </div>
              
              <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); alert(t('success')); }}>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('select_village')}
                  </label>
                  <select className="w-full border-gray-300 rounded-md shadow-sm p-2.5 focus:ring-blue-500 focus:border-blue-500 border">
                    <option value="">-- Select --</option>
                    {MOCK_VILLAGES.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('age_group')}
                  </label>
                  <select className="w-full border-gray-300 rounded-md shadow-sm p-2.5 focus:ring-blue-500 focus:border-blue-500 border">
                    <option value="0-5">0-5</option>
                    <option value="6-14">6-14</option>
                    <option value="15-59">15-59</option>
                    <option value="60+">60+</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('gender')}
                  </label>
                  <select className="w-full border-gray-300 rounded-md shadow-sm p-2.5 focus:ring-blue-500 focus:border-blue-500 border">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('symptom')}
                  </label>
                  <select className="w-full border-gray-300 rounded-md shadow-sm p-2.5 focus:ring-blue-500 focus:border-blue-500 border">
                    <option value="Fever">Fever</option>
                    <option value="Cough">Cough</option>
                    <option value="Diarrhea">Diarrhea</option>
                    <option value="Rash">Rash</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full bg-blue-600 text-white font-medium py-2.5 px-4 rounded-lg hover:bg-blue-700 transition-colors focus:ring-4 focus:ring-blue-200 mt-6"
                >
                  {t('submit')}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
