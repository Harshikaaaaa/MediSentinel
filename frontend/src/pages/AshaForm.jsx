import React, { useState, useEffect } from 'react';
import { FileText, CheckCircle, Plus, X, MapPin, Shield, ShieldCheck, AlertTriangle, Users, Search } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useTranslation } from 'react-i18next';
import HumanBodySelector from '../components/HumanBodySelector';
import OutbreakBanner from '../components/OutbreakBanner';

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
  const [currentUser, setCurrentUser] = useState(null);
  const [assignedPincode, setAssignedPincode] = useState('600014');
  const [registeredLocality, setRegisteredLocality] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  // Jurisdiction & Places
  const [places, setPlaces] = useState([]);
  const [selectedPlaceName, setSelectedPlaceName] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [fetchingPincode, setFetchingPincode] = useState(false);
  const [gpsVerified, setGpsVerified] = useState(false);
  const [gpsError, setGpsError] = useState(null);

  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);

  // Patients
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [patientSearch, setPatientSearch] = useState('');

  // Symptoms
  const [symptomsList, setSymptomsList] = useState([]);
  const [selectedRegion, setSelectedRegion] = useState('head');
  const [currentMajor, setCurrentMajor] = useState('Fever');
  const [currentSub, setCurrentSub] = useState(SYMPTOMS_DICT['Fever'][0]);

  const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';

  useEffect(() => {
    initWorkerData();
  }, []);

  const getCleanPin = (u) => {
    const rawPin = u?.pincode ? String(u.pincode).replace(/\s+/g, '').trim() : '';
    if (/^\d{6}$/.test(rawPin)) return rawPin;
    const rawVillage = u?.village ? String(u.village).replace(/\s+/g, '').trim() : '';
    if (/^\d{6}$/.test(rawVillage)) return rawVillage;
    if (rawPin) return rawPin;
    return '600014';
  };

  const initWorkerData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      const { data: userData } = await supabase.from('users').select('*').eq('id', user.id).single();
      const u = userData || user;
      setCurrentUser(u);

      const pin = getCleanPin(u);
      setAssignedPincode(pin);
      setRegisteredLocality(u?.village || '');
      setLatitude(u?.latitude || null);
      setLongitude(u?.longitude || null);

      fetchPincodePlaces(pin, u?.village);
      fetchJurisdictionPatients(pin, u?.village);
    } catch (e) {
      console.error('Error initializing ASHA data:', e);
    }
  };

  const fetchJurisdictionPatients = async (pin, village) => {
    try {
      const queryPins = village ? `${pin},${village}` : pin;
      const res = await fetch(`${backendUrl}/api/patients?pincode=${queryPins}`);
      if (res.ok) {
        const data = await res.json();
        if (data.status === 'success' && Array.isArray(data.data)) {
          setPatients(data.data);
        }
      }
    } catch (e) {
      console.error('Error fetching patients:', e);
    }
  };

  const fetchPincodePlaces = async (pin, defaultLocality = '') => {
    if (!pin || pin.length !== 6) return;
    setFetchingPincode(true);
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data[0] && data[0].Status === 'Success') {
          const postOffices = data[0].PostOffice || [];
          setPlaces(postOffices);
          if (postOffices.length > 0) {
            setSelectedState(postOffices[0].State || '');
            const match = postOffices.find(p => p.Name.toLowerCase() === (defaultLocality || '').toLowerCase());
            if (match) {
              setSelectedPlaceName(match.Name);
            } else {
              setSelectedPlaceName(postOffices[0].Name);
            }
          }
        } else {
          setPlaces([]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFetchingPincode(false);
    }
  };

  const handleVerifyGps = () => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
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
          const detectedPin = data?.address?.postcode?.replace(/\s+/g, '').trim();

          if (detectedPin && /^\d{6}$/.test(detectedPin) && /^\d{6}$/.test(assignedPincode)) {
            if (detectedPin !== assignedPincode) {
              setGpsVerified(false);
              setGpsError(`Location Mismatch: You are registered to pincode ${assignedPincode}. Detected GPS pincode: ${detectedPin}. ASHA workers can only submit reports from their registered jurisdiction.`);
              setFetchingPincode(false);
              return;
            }
          }
          setGpsVerified(true);
          setGpsError(null);
        } catch (err) {
          // If geocoding timeout, still mark coords
          setGpsVerified(true);
        }
        setFetchingPincode(false);
      },
      (err) => {
        setGpsError(`Unable to retrieve GPS coordinates: ${err.message}. Please enable location permissions.`);
        setFetchingPincode(false);
      },
      { timeout: 8000 }
    );
  };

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedPatientId) {
      setErrorMsg('Please select a patient from your jurisdiction records.');
      return;
    }

    const symptomsToSend = symptomsList.length > 0 ? symptomsList.join(', ') : `${currentMajor} - ${currentSub}`;
    if (!symptomsToSend) {
      setErrorMsg('Please select at least one symptom.');
      return;
    }

    setSubmitting(true);
    const selectedPatient = patients.find(p => p.id.toString() === selectedPatientId);

    const payload = {
      reporter_id: currentUser?.id,
      patient_id: parseInt(selectedPatientId),
      village_name: selectedPlaceName || registeredLocality || 'Assigned Locality',
      state: selectedState,
      age_group: selectedPatient?.age_group || '',
      gender: selectedPatient?.gender || '',
      symptom: symptomsToSend,
      pincode: assignedPincode,
      latitude: latitude,
      longitude: longitude
    };

    try {
      const res = await fetch(`${backendUrl}/api/asha/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.status === 'success') {
        setSuccess(true);
        setSymptomsList([]);
        setSelectedPatientId('');
        setTimeout(() => setSuccess(false), 4000);
      } else {
        setErrorMsg(data.detail || 'Could not submit report. Please check your jurisdiction permissions.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error: Could not connect to the backend server.');
    }
    setSubmitting(false);
  };

  const filteredPatients = patients.filter(p =>
    p.name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
    (p.unique_id && p.unique_id.includes(patientSearch)) ||
    (p.abha_id && p.abha_id.includes(patientSearch))
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* 50 km Radius Warning Yellow/Orange Banner */}
      <OutbreakBanner />

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="bg-blue-600 p-6 text-white">
          <div className="flex items-center space-x-3">
            <div className="bg-white/20 p-2.5 rounded-xl">
              <FileText className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold">{t('log_symptom_report', 'Submit Symptom Report')}</h2>
              <p className="text-blue-100 text-sm mt-0.5">
                ASHA Jurisdiction Surveillance & Health Records
              </p>
            </div>
          </div>
        </div>

        <div className="p-8">
          {success ? (
            <div className="flex flex-col items-center justify-center py-12 text-emerald-600">
              <CheckCircle className="w-16 h-16 mb-4" />
              <h3 className="text-xl font-bold text-slate-800">{t('report_submitted', 'Report Submitted Successfully')}</h3>
              <p className="text-slate-500 mt-2 text-center max-w-md">
                The symptom case has been verified and logged into the MediSentinel surveillance network.
              </p>
              <button 
                onClick={() => setSuccess(false)} 
                className="mt-8 px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold transition-colors"
              >
                {t('log_another_case', 'Submit Another Case')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMsg && (
                <div className="bg-red-50 text-red-700 p-4 rounded-xl text-sm border border-red-200 flex items-start space-x-2">
                  <AlertTriangle className="w-5 h-5 flex-shrink-0 text-red-500 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Jurisdiction Assignment Card */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600">Jurisdiction Assignment</h3>
                    <p className="text-xs text-slate-400">Reports are strictly bound to your assigned physical postal code</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {gpsVerified ? (
                      <span className="inline-flex items-center bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-xs font-bold border border-emerald-300">
                        <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" /> GPS Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleVerifyGps}
                        disabled={fetchingPincode}
                        className="inline-flex items-center bg-blue-100 hover:bg-blue-200 text-blue-700 px-3 py-1 rounded-full text-xs font-bold border border-blue-300 transition-colors"
                      >
                        <MapPin className="w-3.5 h-3.5 mr-1" />
                        {fetchingPincode ? 'Checking GPS...' : 'Verify Live GPS'}
                      </button>
                    )}
                  </div>
                </div>

                {gpsError && (
                  <div className="bg-amber-50 text-amber-800 p-3 rounded-xl text-xs border border-amber-200">
                    ⚠️ {gpsError}
                  </div>
                )}

                <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-400 uppercase">Assigned Pincode</div>
                    <div className="text-xl font-black text-slate-900 mt-0.5">
                      📍 {assignedPincode}
                    </div>
                    {registeredLocality && registeredLocality !== assignedPincode && (
                      <div className="text-xs text-slate-500 mt-1">
                        Registered Locality: <span className="font-semibold text-slate-800">{registeredLocality}</span>
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-medium text-slate-500">Any locality under {assignedPincode}</span>
                  </div>
                </div>

                {places.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                      Select Reporting Locality / Village ({places.length} available under {assignedPincode})
                    </label>
                    <select 
                      value={selectedPlaceName} 
                      onChange={e => setSelectedPlaceName(e.target.value)} 
                      required
                      className="w-full border-slate-300 rounded-xl shadow-sm py-2.5 px-3 bg-white text-slate-800 font-medium focus:ring-blue-500 focus:border-blue-500"
                    >
                      {places.map((p, i) => (
                        <option key={i} value={p.Name}>{p.Name} ({p.District || p.State})</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Patient Selection Dropdown / Searchable Selector */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-bold text-slate-800">
                    Select Patient *
                  </label>
                  <span className="text-xs text-slate-500">
                    {patients.length} Registered in {assignedPincode}
                  </span>
                </div>

                {patients.length === 0 ? (
                  <div className="text-center p-6 bg-white rounded-xl border border-slate-200 text-slate-500">
                    <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium">No patient records found in pincode {assignedPincode}.</p>
                    <p className="text-xs text-slate-400 mt-1">Add patient records under the Patients tab first.</p>
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                      <input
                        type="text"
                        placeholder="Search patient by name, Unique ID, or ABHA..."
                        value={patientSearch}
                        onChange={e => setPatientSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 border-slate-300 rounded-xl text-sm bg-white focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                      {filteredPatients.map(p => {
                        const isSelected = selectedPatientId === p.id.toString();
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedPatientId(p.id.toString())}
                            className={`text-left p-3.5 rounded-xl border transition-all ${
                              isSelected 
                                ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-400' 
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className={`font-bold text-sm ${isSelected ? 'text-emerald-800' : 'text-slate-800'}`}>{p.name}</span>
                              <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-semibold">{p.gender}</span>
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                              Age: {p.age_group} • ID: <span className="font-mono">{p.unique_id}</span>
                            </div>
                            {p.abha_id && (
                              <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                                ABHA: {p.abha_id}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>

              {/* Patient Symptoms Selection */}
              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                <label className="block text-sm font-bold text-slate-800">
                  {t('patient_symptoms', 'Symptom Breakdown')}
                </label>

                <div className="flex flex-col md:flex-row gap-6">
                  <div className="w-full md:w-1/2 bg-white rounded-xl border border-slate-200 p-3 shadow-sm flex items-center justify-center min-h-[300px]">
                    <HumanBodySelector selectedRegion={selectedRegion} onSelectRegion={handleRegionSelect} />
                  </div>
                  
                  <div className="w-full md:w-1/2 flex flex-col justify-center space-y-4">
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                      <h4 className="font-bold text-slate-700 text-sm mb-2">Primary Condition</h4>
                      <select 
                        value={currentMajor} 
                        onChange={e => {
                           setCurrentMajor(e.target.value);
                           setCurrentSub(SYMPTOMS_DICT[e.target.value][0]);
                        }}
                        className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 text-sm focus:ring-blue-500 focus:border-blue-500 bg-white"
                      >
                        {(REGION_SYMPTOM_MAP[selectedRegion] || Object.keys(SYMPTOMS_DICT)).map(major => (
                          <option key={major} value={major}>{major}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                      <h4 className="font-bold text-slate-700 text-sm mb-2">Severity / Sub-Type</h4>
                      <select 
                        value={currentSub} 
                        onChange={e => setCurrentSub(e.target.value)}
                        className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 text-sm focus:ring-blue-500 focus:border-blue-500 bg-white"
                      >
                        {SYMPTOMS_DICT[currentMajor].map(sub => (
                          <option key={sub} value={sub}>{sub}</option>
                        ))}
                      </select>
                    </div>

                    <button 
                      type="button"
                      onClick={handleAddSymptom}
                      className="flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-sm transition-colors shadow-sm"
                    >
                      <Plus className="w-4 h-4 mr-1.5" /> Add Condition
                    </button>
                  </div>
                </div>
                
                {symptomsList.length > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {symptomsList.map((sym, idx) => (
                      <div key={idx} className="flex items-center bg-blue-100 text-blue-800 px-3 py-1.5 rounded-full text-xs font-semibold">
                        <span>{sym}</span>
                        <button 
                          type="button"
                          onClick={() => removeSymptom(sym)}
                          className="ml-2 text-blue-600 hover:text-blue-900 focus:outline-none"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic pt-1">
                    No symptoms added yet. Selected body region: <span className="font-semibold capitalize text-slate-700">{selectedRegion}</span>.
                  </p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting || !selectedPatientId}
                  className="w-full flex justify-center items-center bg-blue-600 text-white font-bold py-3.5 px-4 rounded-xl hover:bg-blue-700 transition-all focus:ring-4 focus:ring-blue-200 disabled:opacity-50 shadow-lg shadow-blue-500/20"
                >
                  {submitting ? 'Submitting Report...' : 'Submit Official Symptom Report'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
