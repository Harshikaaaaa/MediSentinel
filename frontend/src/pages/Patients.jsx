import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Search, Plus, X, Users, Activity } from 'lucide-react';

export default function Patients({ session }) {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [userPincode, setUserPincode] = useState('');
  
  // Form
  const [name, setName] = useState('');
  const [ageGroup, setAgeGroup] = useState('15-59');
  const [gender, setGender] = useState('Female');
  const [address, setAddress] = useState('');
  const [abha, setAbha] = useState('');

  useEffect(() => {
    const init = async () => {
      const { data: userData } = await supabase.from('users').select('village, pincode, assigned_district').eq('id', session.user.id).single();
      const pin = userData?.village || userData?.pincode || userData?.assigned_district || '';
      setUserPincode(pin);
      fetchPatients(pin);
    };
    init();
  }, [session]);

  const fetchPatients = async (pin) => {
    if (!pin) { setLoading(false); return; }
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';
    try {
      const res = await fetch(`${backendUrl}/api/patients?pincode=${pin}`);
      const data = await res.json();
      if (data.status === 'success') {
        setPatients(data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPatient = async (e) => {
    e.preventDefault();
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';
    try {
      const res = await fetch(`${backendUrl}/api/patients`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          age_group: ageGroup,
          gender,
          address,
          abha_id: abha,
          pincode: userPincode,
          created_by: session.user.id
        }),
      });
      const data = await res.json();
      if (data.status === 'success') {
        setShowModal(false);
        setName('');
        setAddress('');
        setAbha('');
        fetchPatients(userPincode);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filtered = patients.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || (p.abha_id && p.abha_id.includes(search)));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Patients</h1>
          <p className="text-slate-500">Manage patient health records in {userPincode}</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-colors flex items-center"
        >
          <Plus className="w-5 h-5 mr-2" />
          New Patient
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input 
              type="text"
              placeholder="Search by name or ABHA ID..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border-slate-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {loading ? (
             <div className="p-8 text-center text-slate-500">Loading patients...</div>
          ) : filtered.length === 0 ? (
             <div className="p-8 text-center text-slate-500">No patients found.</div>
          ) : filtered.map(p => (
            <div key={p.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="bg-emerald-100 text-emerald-600 p-3 rounded-full">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">{p.name}</h3>
                  <p className="text-sm text-slate-500">
                    {p.gender} • {p.age_group} • ID: {p.unique_id}
                  </p>
                </div>
              </div>
              {p.abha_id && (
                <div className="hidden md:block text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                  ABHA: {p.abha_id}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">Register New Patient</h2>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddPatient} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input required type="text" value={name} onChange={e => setName(e.target.value)} className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Age Group</label>
                  <select value={ageGroup} onChange={e => setAgeGroup(e.target.value)} className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500">
                    <option value="0-5">0-5 Years</option>
                    <option value="6-14">6-14 Years</option>
                    <option value="15-59">15-59 Years</option>
                    <option value="60+">60+ Years</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
                  <select value={gender} onChange={e => setGender(e.target.value)} className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500">
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Transgender">Transgender</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                <input required type="text" value={address} onChange={e => setAddress(e.target.value)} className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">ABHA ID (Optional)</label>
                <input type="text" value={abha} onChange={e => setAbha(e.target.value)} placeholder="14-digit ABHA" className="w-full border-slate-300 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500" />
              </div>
              <div className="pt-4 flex space-x-3">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-50">
                  Cancel
                </button>
                <button type="submit" className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-emerald-700 shadow-sm">
                  Save Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
