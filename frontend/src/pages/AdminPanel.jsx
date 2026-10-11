import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Settings, Shield, Search, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useTranslation } from 'react-i18next';

export default function AdminPanel() {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [villages, setVillages] = useState([]);
  const [patients, setPatients] = useState([]);
  const [patientSearch, setPatientSearch] = useState('');
  const [activeTab, setActiveTab] = useState('directory');
  const [editingPincodeUserId, setEditingPincodeUserId] = useState(null);
  const [tempPincodes, setTempPincodes] = useState('');
  
  // New User Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('ASHA');
  const [villageId, setVillageId] = useState('');
  const [assignedDistrict, setAssignedDistrict] = useState('');
  const [pincode, setPincode] = useState('');
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchingPincode, setFetchingPincode] = useState(false);

  const handlePincodeSearch = async () => {
    if (pincode.length !== 6) return;
    setFetchingPincode(true);
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data[0] && data[0].Status === 'Success') {
          const postOffices = data[0].PostOffice;
          setPlaces(postOffices);
          if (postOffices.length > 0) {
            setAssignedDistrict(postOffices[0].State);
            setVillageId('');
          }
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

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';
      const [uRes, vRes, pRes] = await Promise.all([
        fetch(`${baseUrl}/api/users`),
        fetch(`${baseUrl}/api/villages`),
        fetch(`${baseUrl}/api/patients`)
      ]);
      
      const [uData, vData, pData] = await Promise.all([
        uRes.json(), vRes.json(), pRes.json()
      ]);
      
      if (uData.status === 'success') setUsers(uData.data);
      if (vData.status === 'success') setVillages(vData.data);
      if (pData.status === 'success') setPatients(pData.data);
    } catch (err) {
      console.error('Failed to fetch admin data', err);
    }
  };

  const handleDeletePatient = async (patientId) => {
    if (!window.confirm('Are you sure you want to delete this patient record?')) return;
    try {
      const baseUrl = import.meta.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000';
      const res = await fetch(`${baseUrl}/api/patients/${patientId}`, { method: 'DELETE' });
      if (res.ok) {
        setPatients(prev => prev.filter(p => p.id !== patientId));
      } else {
        alert('Failed to delete patient');
      }
    } catch (e) {
      console.error(e);
      alert('API Error');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const selectedPlace = places.find(p => p.Name === villageId);
    const vInfo = selectedPlace ? {
      name: selectedPlace.Name,
      state: selectedPlace.State,
      latitude: null,
      longitude: null
    } : null;

    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'}/api/users`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          full_name: fullName,
          role,
          village_info: vInfo,
          assigned_district: assignedDistrict || null,
          pincode: pincode || null
        }),
      });

      const data = await res.json();
      if (res.ok && data.status === 'success') {
        alert(`User ${fullName} created successfully with role ${role}!`);
        fetchData(); // Refresh the table
        setEmail('');
        setPassword('');
        setFullName('');
        setVillageId('');
        setAssignedDistrict('');
        setPincode('');
        setPlaces([]);
      } else {
        alert(`Error creating user: ${data.detail || 'Unknown error'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to connect to backend API');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (userId, newStatus) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'}/api/users/${userId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        fetchData();
      } else {
        alert('Failed to update status');
      }
    } catch (e) {
      console.error(e);
      alert('API Error');
    }
  };

  const handleSavePincodes = async (userId) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'}/api/users/${userId}/pincodes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pincodes: tempPincodes })
      });
      if (res.ok) {
        setEditingPincodeUserId(null);
        fetchData();
      } else {
        alert('Failed to update pincodes');
      }
    } catch (e) {
      console.error(e);
      alert('API Error');
    }
  };

  const handleRestoreUser = async (userId) => {
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'}/api/users/${userId}/restore`, {
        method: 'POST'
      });
      if (res.ok) {
        fetchData();
      } else {
        alert('Failed to restore user');
      }
    } catch (e) {
      console.error(e);
      alert('API Error');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'}/api/users/${userId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchData();
      } else {
        alert('Failed to delete user');
      }
    } catch (e) {
      console.error(e);
      alert('API Error');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column: Create User Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-indigo-100 p-2 rounded-lg">
            <UserPlus className="h-5 w-5 text-indigo-700" />
          </div>
          <h2 className="text-lg font-semibold text-slate-800">{t('provision_account', 'Provision New Account')}</h2>
        </div>

        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('full_name', 'Full Name')}</label>
            <input 
              type="text" required value={fullName} onChange={e => setFullName(e.target.value)}
              className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('email_address', 'Email Address')}</label>
            <input 
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('temp_password', 'Temporary Password')}</label>
            <input 
              type="password" required value={password} onChange={e => setPassword(e.target.value)}
              className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('system_role', 'System Role')}</label>
            <select 
              value={role} onChange={e => setRole(e.target.value)}
              className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
            >
              <option value="ASHA">ASHA Worker</option>
              <option value="Doctor">District Doctor</option>
              <option value="Official">Health Official</option>
              <option value="Admin">System Admin</option>
            </select>
          </div>
          
          {role !== 'Admin' && (
            <div className="space-y-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <label className="block text-sm font-medium text-slate-800">Location Assignment</label>
              <div className="flex space-x-2">
                <input 
                  type="text" placeholder="Enter 6-digit Pincode" value={pincode}
                  onChange={e => setPincode(e.target.value)}
                  maxLength={6}
                  className="flex-1 border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <button 
                  type="button" onClick={handlePincodeSearch} disabled={fetchingPincode}
                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 rounded-lg font-medium transition-colors"
                >
                  {fetchingPincode ? '...' : 'Search'}
                </button>
              </div>

              {places.length > 0 && role === 'ASHA' && (
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Select Village</label>
                  <select 
                    value={villageId} onChange={e => setVillageId(e.target.value)} required
                    className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
                  >
                    <option value="">-- Select Locality --</option>
                    {places.map((p, i) => (
                      <option key={i} value={p.Name}>{p.Name}</option>
                    ))}
                  </select>
                </div>
              )}
              
              {places.length > 0 && ['Doctor', 'Official'].includes(role) && (
                 <div>
                   <label className="block text-xs font-medium text-slate-500 mb-1">Assigned District</label>
                   <input type="text" disabled value={assignedDistrict} className="w-full border-slate-200 bg-slate-100 rounded-lg shadow-sm py-2 px-3 text-slate-600" />
                 </div>
              )}
            </div>
          )}

          <button 
            type="submit" disabled={loading}
            className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            {t('create_account', 'Create Account')}
          </button>
        </form>
      </div>

      {/* Right Column: User Directory */}
      <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col h-[600px]">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <div className="bg-slate-100 p-2 rounded-lg">
              <Users className="h-5 w-5 text-slate-700" />
            </div>
            <div className="flex space-x-4">
              <button 
                onClick={() => setActiveTab('directory')} 
                className={`text-lg font-semibold ${activeTab === 'directory' ? 'text-slate-800' : 'text-slate-400 hover:text-slate-600'}`}
              >
                {t('user_directory', 'User Directory')}
              </button>
              <button 
                onClick={() => setActiveTab('patients')} 
                className={`text-lg font-semibold flex items-center ${activeTab === 'patients' ? 'text-slate-800' : 'text-slate-400 hover:text-slate-600'}`}
              >
                Patients (EHR)
                {patients.length > 0 && (
                  <span className="ml-2 bg-emerald-100 text-emerald-700 text-xs py-0.5 px-2 rounded-full font-bold">
                    {patients.length}
                  </span>
                )}
              </button>
              <button 
                onClick={() => setActiveTab('pending')} 
                className={`text-lg font-semibold flex items-center ${activeTab === 'pending' ? 'text-slate-800' : 'text-slate-400 hover:text-slate-600'}`}
              >
                {t('pending_approvals', 'Pending Approvals')}
                {users.filter(u => u.status === 'pending').length > 0 && (
                  <span className="ml-2 bg-red-100 text-red-600 text-xs py-0.5 px-2 rounded-full">
                    {users.filter(u => u.status === 'pending').length}
                  </span>
                )}
              </button>
              <button 
                onClick={() => setActiveTab('deleted')} 
                className={`text-lg font-semibold flex items-center ${activeTab === 'deleted' ? 'text-slate-800' : 'text-slate-400 hover:text-slate-600'}`}
              >
                {t('deleted_accounts', 'Deleted Accounts')}
              </button>
            </div>
          </div>
        </div>

        {activeTab === 'patients' ? (
          <div className="flex flex-col flex-1 overflow-hidden">
            <div className="mb-3 flex items-center space-x-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                <input 
                  type="text"
                  placeholder="Search patients by name, 14-digit ID, ABHA ID, or pincode..."
                  value={patientSearch}
                  onChange={e => setPatientSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
              <span className="text-xs text-slate-500 font-medium px-2.5 py-1 bg-slate-100 rounded-lg border border-slate-200">
                {patients.filter(p =>
                  p.name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
                  (p.unique_id && p.unique_id.includes(patientSearch)) ||
                  (p.abha_id && p.abha_id.includes(patientSearch)) ||
                  (p.pincode && p.pincode.includes(patientSearch)) ||
                  (p.address && p.address.toLowerCase().includes(patientSearch.toLowerCase()))
                ).length} / {patients.length} Records
              </span>
            </div>

            <div className="flex-1 overflow-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 font-medium">Patient / Unique ID</th>
                    <th className="px-4 py-3 font-medium">Demographics</th>
                    <th className="px-4 py-3 font-medium">Address & Locality</th>
                    <th className="px-4 py-3 font-medium">ABHA ID</th>
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {patients.filter(p =>
                    p.name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
                    (p.unique_id && p.unique_id.includes(patientSearch)) ||
                    (p.abha_id && p.abha_id.includes(patientSearch)) ||
                    (p.pincode && p.pincode.includes(patientSearch)) ||
                    (p.address && p.address.toLowerCase().includes(patientSearch.toLowerCase()))
                  ).length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-8 text-slate-500">
                        {patients.length === 0 ? 'No patients found in database.' : 'No patients match your search.'}
                      </td>
                    </tr>
                  ) : (
                    patients.filter(p =>
                      p.name?.toLowerCase().includes(patientSearch.toLowerCase()) ||
                      (p.unique_id && p.unique_id.includes(patientSearch)) ||
                      (p.abha_id && p.abha_id.includes(patientSearch)) ||
                      (p.pincode && p.pincode.includes(patientSearch)) ||
                      (p.address && p.address.toLowerCase().includes(patientSearch.toLowerCase()))
                    ).map(p => (
                      <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                        <td className="px-4 py-3 font-medium text-slate-800">
                          <div className="font-semibold">{p.name}</div>
                          <div className="text-xs font-mono text-emerald-600">ID: {p.unique_id || 'N/A'}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-700 font-medium">
                            {p.gender} • {p.age_group}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 text-xs max-w-xs">
                          <div className="truncate" title={p.address}>{p.address || 'N/A'}</div>
                          <span className="font-semibold text-slate-500">📍 {p.pincode}</span>
                        </td>
                        <td className="px-4 py-3">
                          {p.abha_id ? (
                            <span className="text-xs font-mono bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
                              {p.abha_id}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button 
                            onClick={() => handleDeletePatient(p.id)}
                            className="text-xs bg-red-50 text-red-600 hover:bg-red-100 px-2.5 py-1 rounded transition-colors font-medium"
                            title="Delete Patient Record"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0">
                <tr>
                  <th className="px-4 py-3 font-medium">{t('full_name', 'Name')}</th>
                  <th className="px-4 py-3 font-medium">{t('role', 'Role')}</th>
                  <th className="px-4 py-3 font-medium">{t('assignment', 'Assignment')}</th>
                  <th className="px-4 py-3 font-medium">{t('status', 'Status')}</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="text-center py-8 text-slate-500">{t('no_users_found', 'No users found in database.')}</td>
                  </tr>
                ) : (
                  users.filter(u => activeTab === 'directory' ? (u.status !== 'pending' && u.status !== 'deleted') : activeTab === 'pending' ? u.status === 'pending' : u.status === 'deleted').map(u => (
                    <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {u.full_name}
                        {u.phone_number && <div className="text-xs text-slate-500">{u.phone_number}</div>}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center space-x-2">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium
                            ${u.role === 'Admin' ? 'bg-purple-100 text-purple-800' : 
                              u.role === 'Doctor' ? 'bg-blue-100 text-blue-800' :
                              u.role === 'Official' ? 'bg-amber-100 text-amber-800' :
                              'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {u.role === 'Admin' && <Shield className="w-3 h-3 mr-1" />}
                            {u.role}
                          </span>
                          {u.id_proof_url && (
                             <a href={u.id_proof_url} target="_blank" className="text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded hover:bg-slate-200 border border-slate-200 transition-colors" title="View ID">
                               ID
                             </a>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {u.role === 'ASHA' ? 
                          (villages.find(v => v.id.toString() === u.village)?.name || `Village ID: ${u.village}`) 
                          : u.role === 'Admin' ? 'System Admin' 
                          : u.role === 'Doctor' ? (
                            editingPincodeUserId === u.id ? (
                              <div className="flex items-center space-x-1">
                                <input type="text" value={tempPincodes} onChange={e => setTempPincodes(e.target.value)} className="border-slate-300 rounded px-2 py-1 text-xs w-32" placeholder="e.g. 636001,636002" />
                                <button onClick={() => handleSavePincodes(u.id)} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-200">Save</button>
                                <button onClick={() => setEditingPincodeUserId(null)} className="text-xs bg-slate-100 text-slate-700 px-2 py-1 rounded hover:bg-slate-200">Cancel</button>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-2">
                                <span>{u.pincode || u.assigned_district || 'None'}</span>
                                <button onClick={() => { setEditingPincodeUserId(u.id); setTempPincodes(u.pincode || u.assigned_district || ''); }} className="text-xs text-indigo-600 underline">
                                  Edit
                                </button>
                              </div>
                            )
                          )
                          : u.assigned_district || 'District-Wide'}
                      </td>
                      <td className="px-4 py-3">
                        {activeTab === 'pending' ? (
                          <div className="flex space-x-2">
                            <button onClick={() => handleUpdateStatus(u.id, 'approved')} className="text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded hover:bg-emerald-200">
                              {t('approve', 'Approve')}
                            </button>
                            <button onClick={() => handleUpdateStatus(u.id, 'rejected')} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200">
                              {t('reject', 'Reject')}
                            </button>
                            {u.id_proof_url && (
                               <a href={u.id_proof_url} target="_blank" className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200">
                                 {t('view_id', 'View ID')}
                               </a>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <span className={`flex items-center ${activeTab === 'deleted' ? 'text-slate-500' : 'text-emerald-600'}`}>
                              <span className={`w-2 h-2 rounded-full mr-1.5 ${activeTab === 'deleted' ? 'bg-slate-400' : 'bg-emerald-500'}`}></span> 
                              {activeTab === 'deleted' ? t('deleted', 'Deleted') : t('active', 'Active')}
                            </span>
                            {activeTab === 'deleted' ? (
                              <button 
                                onClick={() => handleRestoreUser(u.id)}
                                className="text-xs bg-indigo-50 text-indigo-600 hover:bg-indigo-100 px-2 py-1 rounded transition-colors"
                                title="Restore User"
                              >
                                {t('restore', 'Restore')}
                              </button>
                            ) : (
                              <button 
                                onClick={() => handleDeleteUser(u.id)}
                                className="text-xs bg-red-50 text-red-600 hover:bg-red-100 px-2 py-1 rounded transition-colors"
                                title="Delete User"
                              >
                                {t('delete', 'Delete')}
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// Updated by Harshika
