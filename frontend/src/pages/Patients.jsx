import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Search, Plus, X, Users, Activity, Edit2, Shield } from 'lucide-react';

export default function Patients({ session }) {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [search, setSearch] = useState('');
  const [userRole, setUserRole] = useState('');
  const [userPincode, setUserPincode] = useState('');
  
  // Form State
  const [uniqueId, setUniqueId] = useState('');
  const [name, setName] = useState('');
  const [ageGroup, setAgeGroup] = useState('15-59');
  const [gender, setGender] = useState('Female');
  const [address, setAddress] = useState('');
  const [abha, setAbha] = useState('');

  useEffect(() => {
    const init = async () => {
      try {
        const { data: userData } = await supabase
          .from('users')
          .select('role, village, pincode, assigned_district')
          .eq('id', session.user.id)
          .single();

        const role = userData?.role || '';
        setUserRole(role);
        const pin = userData?.village || userData?.pincode || userData?.assigned_district || '';
        setUserPincode(pin);

        // Admins fetch all records; staff fetch their specific jurisdiction
        fetchPatients(role === 'Admin' ? '' : pin);
      } catch (err) {
        console.error('Error initializing user profile:', err);
        fetchPatients('');
      }
    };
    init();
  }, [session]);

  const fetchPatients = async (pin) => {
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';
    try {
      const url = pin ? `${backendUrl}/api/patients?pincode=${pin}` : `${backendUrl}/api/patients`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.status === 'success') {
        setPatients(data.data || []);
      }
    } catch (e) {
      console.error('Error fetching patients:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenNewModal = () => {
    setEditingPatient(null);
    setUniqueId(Math.floor(10000000000000 + Math.random() * 90000000000000).toString());
    setName('');
    setAgeGroup('15-59');
    setGender('Female');
    setAddress('');
    setAbha('');
    setShowModal(true);
  };

  const handleOpenEditModal = (p) => {
    setEditingPatient(p);
    setUniqueId(p.unique_id || '');
    setName(p.name || '');
    setAgeGroup(p.age_group || '15-59');
    setGender(p.gender || 'Female');
    setAddress(p.address || '');
    setAbha(p.abha_id || '');
    setShowModal(true);
  };

  const handleSubmitPatient = async (e) => {
    e.preventDefault();
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';

    if (editingPatient) {
      // Edit existing patient
      try {
        const res = await fetch(`${backendUrl}/api/patients/${editingPatient.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            age_group: ageGroup,
            gender,
            address,
            abha_id: abha || null,
          }),
        });
        const data = await res.json();
        if (data.status === 'success') {
          setShowModal(false);
          fetchPatients(userRole === 'Admin' ? '' : userPincode);
        } else {
          alert('Failed to update patient: ' + (data.detail || 'Unknown error'));
        }
      } catch (e) {
        console.error(e);
        alert('API error while updating patient');
      }
    } else {
      // Create new patient
      try {
        const res = await fetch(`${backendUrl}/api/patients`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            unique_id: uniqueId,
            age_group: ageGroup,
            gender,
            address,
            abha_id: abha || null,
            pincode: userPincode || '600014',
            created_by: session.user.id
          }),
        });
        const data = await res.json();
        if (data.status === 'success') {
          setShowModal(false);
          fetchPatients(userRole === 'Admin' ? '' : userPincode);
        } else {
          alert('Failed to register patient: ' + (data.detail || 'Unknown error'));
        }
      } catch (e) {
        console.error(e);
        alert('API error while saving patient');
      }
    }
  };

  const filtered = patients.filter(p =>
    p.name?.toLowerCase().includes(search.toLowerCase()) ||
    (p.unique_id && p.unique_id.includes(search)) ||
    (p.abha_id && p.abha_id.includes(search)) ||
    (p.pincode && p.pincode.includes(search)) ||
    (p.address && p.address.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-slate-800">Patients Directory</h1>
            {userRole === 'Admin' && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
                <Shield className="w-3 h-3 mr-1" />
                Admin View (All Localities)
              </span>
            )}
          </div>
          <p className="text-slate-500 mt-1">
            {userRole === 'Admin' 
              ? `Manage EHR patient records nationwide (${patients.length} registered)`
              : `Manage patient health records in ${userPincode || 'your assigned area'} (${patients.length} registered)`}
          </p>
        </div>
        <button 
          onClick={handleOpenNewModal}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-colors flex items-center"
        >
          <Plus className="w-5 h-5 mr-2" />
          New Patient
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text"
              placeholder="Search by name, 14-digit ID, ABHA, or pincode..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm border-slate-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>
          <span className="text-xs text-slate-500 font-medium px-3 py-1.5 bg-white border border-slate-200 rounded-lg shadow-2xs">
            Showing {filtered.length} of {patients.length} patients
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {loading ? (
             <div className="p-8 text-center text-slate-500">Loading patients...</div>
          ) : filtered.length === 0 ? (
             <div className="p-8 text-center text-slate-500">
               {patients.length === 0 ? 'No patients found in database.' : 'No patients match your search.'}
             </div>
          ) : filtered.map(p => (
            <div key={p.id} className="p-4 hover:bg-slate-50/70 transition-colors flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-emerald-100 text-emerald-700 p-3 rounded-full">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="font-bold text-slate-800 text-base">{p.name}</h3>
                    <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                      ID: {p.unique_id || 'N/A'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {p.gender} • {p.age_group} Years • {p.address ? `${p.address} (📍 ${p.pincode})` : `📍 ${p.pincode}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                {p.abha_id && (
                  <div className="hidden md:block text-xs font-mono text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                    ABHA: {p.abha_id}
                  </div>
                )}
                <button
                  onClick={() => handleOpenEditModal(p)}
                  className="inline-flex items-center text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors"
                  title="Edit Patient Information"
                >
                  <Edit2 className="w-3.5 h-3.5 mr-1 text-slate-500" />
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">
                {editingPatient ? 'Edit Patient Information' : 'Register New Patient'}
              </h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitPatient} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                  14-Digit Unique ID (System Generated)
                </label>
                <input 
                  type="text" 
                  value={uniqueId} 
                  disabled 
                  className="w-full bg-slate-100 border border-slate-200 rounded-lg py-2 px-3 text-slate-500 font-mono text-sm cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input 
                  required 
                  type="text" 
                  value={name} 
                  onChange={e => setName(e.target.value)} 
                  className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500" 
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Age Group</label>
                  <select 
                    value={ageGroup} 
                    onChange={e => setAgeGroup(e.target.value)} 
                    className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="0-5">0-5 Years</option>
                    <option value="6-14">6-14 Years</option>
                    <option value="15-59">15-59 Years</option>
                    <option value="60+">60+ Years</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
                  <select 
                    value={gender} 
                    onChange={e => setGender(e.target.value)} 
                    className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Transgender">Transgender</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address / Street</label>
                <input 
                  required 
                  type="text" 
                  value={address} 
                  onChange={e => setAddress(e.target.value)} 
                  className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500" 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">ABHA ID (Optional)</label>
                <input 
                  type="text" 
                  value={abha} 
                  onChange={e => setAbha(e.target.value)} 
                  placeholder="e.g. 14-8742-1983-5012" 
                  className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500" 
                />
              </div>
              <div className="pt-4 flex space-x-3">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="flex-1 bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-700 shadow-sm transition-colors"
                >
                  {editingPatient ? 'Update Patient' : 'Save Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
