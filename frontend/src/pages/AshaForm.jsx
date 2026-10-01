import React, { useState, useEffect } from 'react';
import { FileText, CheckCircle, Plus, X } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useTranslation } from 'react-i18next';
import HumanBodySelector from '../components/HumanBodySelector';

const REGION_SYMPTOM_MAP = {
  'head': [
    'Fever', 'Headache', 'Dizziness', 'Vision Problems', 
    'Sore Throat', 'Loss of Taste/Smell', 'Ear Pain', 'Nasal Congestion', 'Confusion'
  ],
  'chest': [
    'Cough', 'Breathing Difficulty', 'Chest Pain', 'Palpitations', 'Wheezing', 'Coughing up Blood'
  ],
  'abdomen': [
    'Abdominal Pain', 'Nausea', 'Diarrhea', 'Vomiting', 'Constipation', 'Bloating', 'Loss of Appetite'
  ],
  'pelvis': [
    'Pelvic Pain', 'Painful Urination', 'Blood in Urine', 'Irregular Bleeding', 'Rash (Groin)'
  ],
  'arms': [
    'Arm Pain', 'Joint Pain (Shoulder/Elbow/Wrist)', 'Numbness/Tingling (Arms)', 'Rash (Arms)', 'Muscle Weakness (Arms)'
  ],
  'legs': [
    'Leg Pain', 'Joint Pain (Hip/Knee/Ankle)', 'Swelling (Edema)', 'Numbness/Tingling (Legs)', 'Rash (Legs)', 'Muscle Weakness (Legs)'
  ]
};

const SYMPTOMS_DICT = {
    // Head & Neck
    "Fever": ["Low Grade (<100°F)", "High Grade (>101°F)", "With Chills", "Continuous", "Intermittent"],
    "Headache": ["Mild", "Severe", "Throbbing", "One-sided (Migraine)", "Tension/Band-like"],
    "Dizziness": ["Lightheadedness", "Vertigo (Spinning)", "Fainting Spells"],
    "Vision Problems": ["Blurry Vision", "Double Vision", "Sensitivity to Light", "Loss of Vision"],
    "Sore Throat": ["Mild Pain", "Difficulty Swallowing", "With White Patches"],
    "Loss of Taste/Smell": ["Partial Loss", "Complete Loss", "Altered Taste/Smell"],
    "Ear Pain": ["Sharp Pain", "Dull Ache", "With Discharge", "Hearing Loss"],
    "Nasal Congestion": ["Runny Nose", "Stuffy Nose", "Sinus Pressure", "Yellow/Green Discharge"],
    "Confusion": ["Mild Disorientation", "Severe Delirium", "Memory Loss"],

    // Chest & Upper Back
    "Cough": ["Dry Cough", "Wet/Productive Cough", "Barking Cough", "Chronic (>3 weeks)"],
    "Coughing up Blood": ["Streaks of Blood", "Large amounts (Hemoptysis)"],
    "Breathing Difficulty": ["Mild Shortness of Breath", "Severe at Rest", "Painful Breathing (Pleurisy)"],
    "Chest Pain": ["Sharp/Stabbing", "Dull/Aching", "Crushing Pressure", "Radiating to Jaw/Arm"],
    "Palpitations": ["Fast Heartbeat", "Irregular/Fluttering", "With Dizziness"],
    "Wheezing": ["Mild Whistling", "Severe Gasping", "Asthmatic"],

    // Abdomen & Spine
    "Abdominal Pain": ["Upper Abdomen", "Lower Abdomen", "Cramps", "Severe/Sharp", "Radiating to Back"],
    "Nausea": ["Mild", "Severe", "Persistent"],
    "Vomiting": ["Once/Twice", "Persistent", "Projectile", "With Blood"],
    "Diarrhea": ["Watery", "Bloody (Dysentery)", "Mucus", "More than 5 times/day"],
    "Constipation": ["Mild/Occasional", "Severe (>3 days)", "With Severe Pain"],
    "Bloating": ["Mild Discomfort", "Severe Swelling", "With Excessive Gas"],
    "Loss of Appetite": ["Recent", "Chronic/Weight Loss"],

    // Pelvis
    "Pelvic Pain": ["Dull Ache", "Sharp Pain", "Cramping"],
    "Painful Urination": ["Mild Burning", "Severe Pain", "Frequent Urge"],
    "Blood in Urine": ["Pinkish", "Dark Red/Brown", "With Clots"],
    "Irregular Bleeding": ["Spotting", "Heavy Bleeding", "Post-menopausal"],
    "Rash (Groin)": ["Itchy/Red", "Blisters", "Fungal-like"],

    // Arms
    "Arm Pain": ["Muscle Ache", "Sharp/Shooting", "Radiating"],
    "Joint Pain (Shoulder/Elbow/Wrist)": ["Mild Stiffness", "Severe/Swollen", "Red/Warm"],
    "Numbness/Tingling (Arms)": ["Fingers only", "Entire Arm", "Pins and Needles"],
    "Rash (Arms)": ["Red Spots", "Itchy/Hives", "Blisters", "Dry/Scaly"],
    "Muscle Weakness (Arms)": ["Mild", "Unable to Lift Items"],

    // Legs
    "Leg Pain": ["Calf Cramps", "Thigh Pain", "Deep Bone Ache", "Shooting down leg (Sciatica)"],
    "Joint Pain (Hip/Knee/Ankle)": ["Mild Stiffness", "Severe/Swollen", "Difficulty Walking"],
    "Swelling (Edema)": ["Pitting (Leaves dent)", "Non-pitting", "Red and Warm"],
    "Numbness/Tingling (Legs)": ["Toes only", "Entire Leg", "Pins and Needles"],
    "Rash (Legs)": ["Red Spots", "Itchy/Hives", "Blisters", "Ulcers/Open Wounds"],
    "Muscle Weakness (Legs)": ["Mild", "Unable to Stand/Walk"]
};

export default function AshaForm() {
  const { t } = useTranslation();
  const [villageInfo, setVillageInfo] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Pincode state
  const [pincode, setPincode] = useState('');
  const [places, setPlaces] = useState([]);
  const [selectedPlaceName, setSelectedPlaceName] = useState('');
  const [fetchingPincode, setFetchingPincode] = useState(false);

  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);

  // Form state
  const [ageGroup, setAgeGroup] = useState('0-5');
  const [gender, setGender] = useState('Male');
  const [symptomsList, setSymptomsList] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState('head');
  const [currentMajor, setCurrentMajor] = useState('Fever');
  const [currentSub, setCurrentSub] = useState(SYMPTOMS_DICT['Fever'][0]);

  const handleRegionSelect = (regionId) => {
    setSelectedRegion(regionId);
    const availableSymptoms = REGION_SYMPTOM_MAP[regionId] || Object.keys(SYMPTOMS_DICT);
    setCurrentMajor(availableSymptoms[0]);
    setCurrentSub(SYMPTOMS_DICT[availableSymptoms[0]][0]);
  };

  const handleAddSymptom = () => {
    const combined = `${currentMajor} - ${currentSub}`;
    if (!symptomsList.includes(combined)) {
      setSymptomsList([...symptomsList, combined]);
    }
  };

  const removeSymptom = (symToRemove) => {
    setSymptomsList(symptomsList.filter(s => s !== symToRemove));
  };

  const handlePincodeSearch = async () => {
    if (pincode.length !== 6) return;
    setFetchingPincode(true);
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data[0] && data[0].Status === 'Success') {
          setPlaces(data[0].PostOffice);
          setSelectedPlaceName('');
        } else {
          setPlaces([]);
        }
      } else {
        setPlaces([]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFetchingPincode(false);
    }
  };

  const handleGpsLocation = () => {
    if (!navigator.geolocation) {
      setErrorMsg('Geolocation is not supported by your browser');
      return;
    }
    setFetchingPincode(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        setLatitude(lat);
        setLongitude(lon);
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
          const data = await res.json();
          if (data && data.address && data.address.postcode) {
             setPincode(data.address.postcode);
             // We can also trigger the pincode search
          }
        } catch(e) {}
        setFetchingPincode(false);
      },
      () => {
        setErrorMsg('Unable to retrieve your location');
        setFetchingPincode(false);
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    
    const selectedPlace = places.find(p => p.Name === selectedPlaceName);
    const vInfo = selectedPlace ? {
      name: selectedPlace.Name,
      state: selectedPlace.State,
      latitude: null,
      longitude: null
    } : null;

    const { data: { user } } = await supabase.auth.getUser();

    const payload = {
      village_info: vInfo,
      age_group: ageGroup,
      gender: gender,
      symptom: symptomsList.join(', ') || `${currentMajor} - ${currentSub}`, // fallback if they didn't explicitly add but clicked submit
      pincode: pincode,
      latitude: latitude,
      longitude: longitude,
      reported_via: "Web",
      reporter_id: user?.id
    };

    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000'}/api/symptoms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        setSuccess(true);
        setSymptomsList([]);
        setTimeout(() => setSuccess(false), 3000);
      } else {
        const data = await res.json().catch(() => ({}));
        setErrorMsg(`Failed to submit report: ${data.detail || res.statusText}`);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error: Could not connect to the backend.');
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
              <h2 className="text-xl font-bold">{t('log_symptom_report', 'Log Symptom Report')}</h2>
              <p className="text-blue-100 text-sm mt-1">
                {t('provide_details', 'Please provide location and patient details below')}
              </p>
            </div>
          </div>
        </div>

        <div className="p-8">
          {success ? (
            <div className="flex flex-col items-center justify-center py-12 text-emerald-600">
              <CheckCircle className="w-16 h-16 mb-4" />
              <h3 className="text-xl font-bold text-slate-800">{t('report_submitted', 'Report Submitted')}</h3>
              <p className="text-slate-500 mt-2 text-center">
                {t('report_logged', 'The case has been successfully logged into the MediSentinel database.')}
              </p>
              <button 
                onClick={() => setSuccess(false)} 
                className="mt-8 px-6 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors"
              >
                {t('log_another_case', 'Log Another Case')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMsg && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center border border-red-200">
                  <span className="block sm:inline">{errorMsg}</span>
                </div>
              )}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
                <label className="block text-sm font-medium text-slate-700">
                  {t('location_verification', 'Location Verification')}
                </label>
                <div className="flex space-x-2">
                  <input 
                    type="text" placeholder={t('enter_pincode', 'Enter 6-digit Pincode')} 
                    value={pincode} onChange={e => setPincode(e.target.value)}
                    maxLength={6} required
                    className="flex-1 border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <button 
                    type="button" onClick={handlePincodeSearch} disabled={fetchingPincode}
                    className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 rounded-lg font-medium transition-colors"
                  >
                    {fetchingPincode ? '...' : t('search', 'Search')}
                  </button>
                  <button 
                    type="button" onClick={handleGpsLocation} disabled={fetchingPincode}
                    className="bg-blue-100 hover:bg-blue-200 text-blue-700 px-4 rounded-lg font-medium transition-colors flex items-center"
                  >
                    📍 {t('gps', 'GPS')}
                  </button>
                </div>

                {places.length > 0 && (
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">{t('select_village_locality', 'Select Village / Locality')}</label>
                    <select 
                      value={selectedPlaceName} onChange={e => setSelectedPlaceName(e.target.value)} required
                      className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="">-- Select --</option>
                      {places.map((p, i) => (
                        <option key={i} value={p.Name}>{p.Name}, {p.State}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {t('patient_age_group', 'Patient Age Group')}
                  </label>
                  <select 
                    value={ageGroup} 
                    onChange={e => setAgeGroup(e.target.value)}
                    className="w-full border-slate-300 rounded-xl shadow-sm py-3 px-4 focus:ring-blue-500 focus:border-blue-500 bg-slate-50"
                  >
                    <option value="0-5">{t('age_0_5', '0-5 Years (Infant/Child)')}</option>
                    <option value="6-14">{t('age_6_14', '6-14 Years (Child/Teen)')}</option>
                    <option value="15-59">{t('age_15_59', '15-59 Years (Adult)')}</option>
                    <option value="60+">{t('age_60_plus', '60+ Years (Senior)')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {t('patient_gender', 'Patient Gender')}
                  </label>
                  <select 
                    value={gender} 
                    onChange={e => setGender(e.target.value)}
                    className="w-full border-slate-300 rounded-xl shadow-sm py-3 px-4 focus:ring-blue-500 focus:border-blue-500 bg-slate-50"
                  >
                    <option value="Male">{t('gender_male', 'Male')}</option>
                    <option value="Female">{t('gender_female', 'Female')}</option>
                    <option value="Other">{t('gender_other', 'Other')}</option>
                  </select>
                </div>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <label className="block text-sm font-medium text-slate-700 mb-3">
                  {t('patient_symptoms', 'Patient Symptoms')}
                </label>
                <div className="flex flex-col md:flex-row gap-6 mb-4">
                  <div className="w-full md:w-1/2 bg-white rounded-xl border border-slate-200 p-2 shadow-sm flex items-center justify-center min-h-[300px]">
                    <HumanBodySelector selectedRegion={selectedRegion} onSelectRegion={handleRegionSelect} />
                  </div>
                  
                  <div className="w-full md:w-1/2 flex flex-col justify-center space-y-4">
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                      <h4 className="font-bold text-slate-700 mb-2">Select Condition</h4>
                      <select 
                        value={currentMajor} 
                        onChange={e => {
                           setCurrentMajor(e.target.value);
                           setCurrentSub(SYMPTOMS_DICT[e.target.value][0]);
                        }}
                        className="w-full border-slate-300 rounded-lg shadow-sm py-2.5 px-3 focus:ring-blue-500 focus:border-blue-500"
                      >
                        {(REGION_SYMPTOM_MAP[selectedRegion] || Object.keys(SYMPTOMS_DICT)).map(major => (
                          <option key={major} value={major}>{t(`sym_${major.replace(/\s/g, '_').replace(/\//g, '_').toLowerCase()}`, major)}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                      <h4 className="font-bold text-slate-700 mb-2">Select Severity / Type</h4>
                      <select 
                        value={currentSub} 
                        onChange={e => setCurrentSub(e.target.value)}
                        className="w-full border-slate-300 rounded-lg shadow-sm py-2.5 px-3 focus:ring-blue-500 focus:border-blue-500"
                      >
                        {SYMPTOMS_DICT[currentMajor].map(sub => (
                          <option key={sub} value={sub}>{t(`sub_${sub.replace(/\s/g, '_').replace(/\//g, '_').toLowerCase()}`, sub)}</option>
                        ))}
                      </select>
                    </div>

                    <button 
                      type="button"
                      onClick={handleAddSymptom}
                      className="flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-3 rounded-xl font-medium transition-colors shadow-sm"
                    >
                      <Plus className="w-5 h-5 mr-2" /> {t('add_symptom', 'Add Symptom')}
                    </button>
                  </div>
                </div>
                
                {symptomsList.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {symptomsList.map((sym, idx) => (
                      <div key={idx} className="flex items-center bg-blue-100 text-blue-800 px-3 py-1.5 rounded-full text-sm font-medium">
                        <span>{sym.split(' - ').map((s, idx) => idx === 0 ? t(`sym_${s.replace(/\s/g, '_').replace(/\//g, '_').toLowerCase()}`, s) : t(`sub_${s.replace(/\s/g, '_').replace(/\//g, '_').toLowerCase()}`, s)).join(' - ')}</span>
                        <button 
                          type="button"
                          onClick={() => removeSymptom(sym)}
                          className="ml-2 text-blue-600 hover:text-blue-900 focus:outline-none"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500 italic">
                    {t('no_symptoms_added', 'No symptoms added yet. Please add at least one symptom above.')}
                  </p>
                )}
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={submitting || (symptomsList.length === 0 && !currentMajor) || (!selectedPlaceName && places.length > 0) || (places.length === 0 && !selectedPlaceName)}
                  className="w-full flex justify-center items-center bg-blue-600 text-white font-medium py-3.5 px-4 rounded-xl hover:bg-blue-700 transition-all focus:ring-4 focus:ring-blue-200 disabled:opacity-70 shadow-lg shadow-blue-500/30"
                >
                  {submitting ? t('submitting', 'Submitting to database...') : t('submit_official_report', 'Submit Official Report')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

// Updated by Harshika
