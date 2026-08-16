import React, { useState, useEffect } from 'react';
import { FileText, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function AshaForm() {
  const [villageInfo, setVillageInfo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Pincode state
  const [pincode, setPincode] = useState('');
  const [places, setPlaces] = useState([]);
  const [selectedPlaceName, setSelectedPlaceName] = useState('');
  const [fetchingPincode, setFetchingPincode] = useState(false);

  // Form state
  const [ageGroup, setAgeGroup] = useState('0-5');
  const [gender, setGender] = useState('Male');
  const [symptom, setSymptom] = useState('Fever - High Grade');

  const handlePincodeSearch = async () => {
    if (pincode.length !== 6) return;
    setFetchingPincode(true);
    try {
      const res = await fetch(`http://api.zippopotam.us/in/${pincode}`);
      if (res.ok) {
        const data = await res.json();
        setPlaces(data.places || []);
        setSelectedPlaceName('');
      } else {
        setPlaces([]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFetchingPincode(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    const selectedPlace = places.find(p => p['place name'] === selectedPlaceName);
    const vInfo = selectedPlace ? {
      name: selectedPlace['place name'],
      state: selectedPlace['state'],
      latitude: parseFloat(selectedPlace['latitude']) || 0,
      longitude: parseFloat(selectedPlace['longitude']) || 0
    } : null;

    const payload = {
      village_info: vInfo,
      age_group: ageGroup,
      gender: gender,
      symptom: symptom,
      reported_via: "Web"
    };

    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'}/api/symptoms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      }
    } catch (err) {
      console.error(err);
    }
    setSubmitting(false);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-blue-600 p-6 text-white">
          <div className="flex items-center space-x-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <FileText className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Log Symptom Report</h2>
              <p className="text-blue-100 text-sm mt-1">
                Please provide location and patient details below
              </p>
            </div>
          </div>
        </div>

        <div className="p-8">
          {success ? (
            <div className="flex flex-col items-center justify-center py-12 text-emerald-600">
              <CheckCircle className="w-16 h-16 mb-4" />
              <h3 className="text-xl font-bold text-slate-800">Report Submitted</h3>
              <p className="text-slate-500 mt-2 text-center">
                The case has been successfully logged into the MediSentinel database.
              </p>
              <button 
                onClick={() => setSuccess(false)} 
                className="mt-8 px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors"
              >
                Log Another Case
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
                <label className="block text-sm font-medium text-slate-700">
                  Location Verification
                </label>
                <div className="flex space-x-2">
                  <input 
                    type="text" placeholder="Enter 6-digit Pincode" 
                    value={pincode} onChange={e => setPincode(e.target.value)}
                    maxLength={6} required
                    className="flex-1 border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <button 
                    type="button" onClick={handlePincodeSearch} disabled={fetchingPincode}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 rounded-lg font-medium transition-colors"
                  >
                    {fetchingPincode ? '...' : 'Search'}
                  </button>
                </div>

                {places.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Select Village / Locality</label>
                    <select 
                      value={selectedPlaceName} onChange={e => setSelectedPlaceName(e.target.value)} required
                      className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">-- Select --</option>
                      {places.map((p, i) => (
                        <option key={i} value={p['place name']}>{p['place name']}, {p['state']}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Patient Age Group
                  </label>
                  <select 
                    value={ageGroup} 
                    onChange={e => setAgeGroup(e.target.value)}
                    className="w-full border-slate-300 rounded-xl shadow-sm py-3 px-4 focus:ring-blue-500 focus:border-blue-500 bg-slate-50"
                  >
                    <option value="0-5">0-5 Years (Infant/Child)</option>
                    <option value="6-14">6-14 Years (Child/Teen)</option>
                    <option value="15-59">15-59 Years (Adult)</option>
                    <option value="60+">60+ Years (Senior)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Patient Gender
                  </label>
                  <select 
                    value={gender} 
                    onChange={e => setGender(e.target.value)}
                    className="w-full border-slate-300 rounded-xl shadow-sm py-3 px-4 focus:ring-blue-500 focus:border-blue-500 bg-slate-50"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Primary Symptom
                </label>
                <select 
                  value={symptom} 
                  onChange={e => setSymptom(e.target.value)}
                  className="w-full border-slate-300 rounded-xl shadow-sm py-3 px-4 focus:ring-blue-500 focus:border-blue-500 bg-slate-50"
                >
                  <option value="Fever - High Grade">Fever - High Grade</option>
                  <option value="Fever - Low Grade">Fever - Low Grade</option>
                  <option value="Cough - Dry">Cough - Dry Cough</option>
                  <option value="Cough - Wet">Cough - Wet Cough</option>
                  <option value="Diarrhea - Watery">Diarrhea - Watery</option>
                  <option value="Rash - Red Spots">Rash - Red Spots</option>
                  <option value="Headache - Severe">Headache - Severe</option>
                  <option value="Breathing Difficulty">Breathing Difficulty</option>
                </select>
                <p className="text-xs text-slate-500 mt-2">Select from the standardized WHO symptom dictionary.</p>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex justify-center items-center bg-blue-600 text-white font-medium py-3.5 px-4 rounded-xl hover:bg-blue-700 transition-all focus:ring-4 focus:ring-blue-200 disabled:opacity-70 shadow-lg shadow-blue-500/30"
                >
                  {submitting ? 'Submitting to database...' : 'Submit Official Report'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
