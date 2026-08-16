import React, { useState, useEffect } from 'react';
import { FileText, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function AshaForm() {
  const [villageInfo, setVillageInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Form state
  const [ageGroup, setAgeGroup] = useState('0-5');
  const [gender, setGender] = useState('Male');
  const [symptom, setSymptom] = useState('Fever');

  useEffect(() => {
    const fetchAshaVillage = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: userData } = await supabase.from('users').select('village').eq('id', user.id).single();
        if (userData?.village) {
          const { data: vData } = await supabase.from('villages').select('*').eq('id', userData.village).single();
          setVillageInfo(vData);
        }
      }
      setLoading(false);
    };
    fetchAshaVillage();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    
    const payload = {
      village_id: villageInfo?.id,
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

  if (loading) return <div className="p-8 text-center text-slate-500">Loading your assignments...</div>;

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
                Assigned Village: <strong className="bg-white/20 px-2 py-0.5 rounded">{villageInfo?.name || 'Unknown'}</strong>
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
