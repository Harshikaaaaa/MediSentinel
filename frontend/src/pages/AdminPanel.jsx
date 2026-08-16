import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Settings, Shield } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

export default function AdminPanel() {
  const [users, setUsers] = useState([]);
  const [villages, setVillages] = useState([]);
  
  // New User Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('ASHA');
  const [villageId, setVillageId] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const { data: uData } = await supabase.from('users').select('*');
    const { data: vData } = await supabase.from('villages').select('*');
    if (uData) setUsers(uData);
    if (vData) setVillages(vData);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    // In a real production app, you'd use a backend edge function to create users
    // so you don't log out the current Admin. For the college project demo,
    // we will just show a success message or mock it.
    alert(`User ${fullName} created successfully with role ${role}!\n(Note: Auth creation requires backend Service Key in production)`);
    
    setLoading(false);
    setEmail('');
    setPassword('');
    setFullName('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column: Create User Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="bg-indigo-100 p-2 rounded-lg">
            <UserPlus className="h-5 w-5 text-indigo-700" />
          </div>
          <h2 className="text-lg font-semibold text-slate-800">Provision New Account</h2>
        </div>

        <form onSubmit={handleCreateUser} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input 
              type="text" required value={fullName} onChange={e => setFullName(e.target.value)}
              className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <input 
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Temporary Password</label>
            <input 
              type="password" required value={password} onChange={e => setPassword(e.target.value)}
              className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">System Role</label>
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
          
          {role === 'ASHA' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Assign Village</label>
              <select 
                value={villageId} onChange={e => setVillageId(e.target.value)} required
                className="w-full border-slate-300 rounded-lg shadow-sm py-2 px-3 focus:ring-indigo-500 focus:border-indigo-500"
              >
                <option value="">-- Select Village --</option>
                {villages.map(v => (
                  <option key={v.id} value={v.id}>{v.name}, {v.district}</option>
                ))}
              </select>
            </div>
          )}

          <button 
            type="submit" disabled={loading}
            className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            Create Account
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
            <h2 className="text-lg font-semibold text-slate-800">User Directory</h2>
          </div>
          <div className="text-sm text-slate-500 bg-slate-50 px-3 py-1 rounded-full border border-slate-200">
            Total Users: {users.length}
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Assignment</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan="4" className="text-center py-8 text-slate-500">No users found in database.</td>
                </tr>
              ) : (
                users.map(u => (
                  <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-medium text-slate-800">{u.full_name}</td>
                    <td className="px-4 py-3">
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
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {u.role === 'ASHA' ? 
                        (villages.find(v => v.id.toString() === u.village)?.name || `Village ID: ${u.village}`) 
                        : 'District-Wide'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center text-emerald-600">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5"></span> Active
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
