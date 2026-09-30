import React, { useState, useEffect } from 'react';
import { FileText, Trash2, Search, Filter } from 'lucide-react';

export default function SymptomHistory({ role }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterRegion, setFilterRegion] = useState('All');
  const [filterRole, setFilterRole] = useState('All');
  const [filterSymptom, setFilterSymptom] = useState('');

  const fetchReports = async () => {
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'}/api/reports`);
      const data = await res.json();
      if (data.status === 'success') setReports(data.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this symptom report?')) return;
    try {
      const res = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'}/api/reports/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        fetchReports();
      } else {
        alert('Failed to delete');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getRegion = (state) => {
    if (!state) return 'Unknown';
    const lower = state.toLowerCase();
    if (['tamil nadu', 'kerala', 'karnataka', 'andhra pradesh', 'telangana'].some(s => lower.includes(s))) return 'South India';
    if (['delhi', 'punjab', 'haryana', 'uttar pradesh', 'uttarakhand', 'himachal'].some(s => lower.includes(s))) return 'North India';
    if (['maharashtra', 'gujarat', 'rajasthan', 'goa'].some(s => lower.includes(s))) return 'West India';
    if (['west bengal', 'bihar', 'odisha', 'jharkhand', 'assam'].some(s => lower.includes(s))) return 'East India';
    return 'Other';
  };

  const filteredReports = reports.filter(r => {
    const regionMatch = filterRegion === 'All' || getRegion(r.villages?.state) === filterRegion;
    const roleMatch = filterRole === 'All' || r.users?.role === filterRole;
    const symptomMatch = filterSymptom === '' || r.symptom.toLowerCase().includes(filterSymptom.toLowerCase());
    return regionMatch && roleMatch && symptomMatch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Symptom History</h1>
          <p className="text-slate-500">View and manage all reported symptoms across the network.</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 flex flex-wrap gap-4 items-center">
        <div className="flex items-center space-x-2">
          <Filter className="w-5 h-5 text-slate-400" />
          <span className="font-medium text-slate-700">Filters:</span>
        </div>
        <select value={filterRegion} onChange={e => setFilterRegion(e.target.value)} className="border-slate-200 rounded-lg text-sm">
          <option value="All">All Regions</option>
          <option value="North India">North India</option>
          <option value="South India">South India</option>
          <option value="East India">East India</option>
          <option value="West India">West India</option>
        </select>
        <select value={filterRole} onChange={e => setFilterRole(e.target.value)} className="border-slate-200 rounded-lg text-sm">
          <option value="All">All Roles</option>
          <option value="ASHA">ASHA Worker</option>
          <option value="Doctor">Doctor</option>
          <option value="Official">Official</option>
          <option value="Admin">Admin</option>
        </select>
        <div className="flex items-center border border-slate-200 rounded-lg px-3 py-1.5 bg-white flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 mr-2" />
          <input 
            type="text" placeholder="Search symptoms..."
            value={filterSymptom} onChange={e => setFilterSymptom(e.target.value)}
            className="border-none p-0 focus:ring-0 text-sm w-full"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50">
              <tr>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 font-medium">Reporter</th>
                <th className="px-6 py-4 font-medium">Location & Region</th>
                <th className="px-6 py-4 font-medium">Patient Details</th>
                <th className="px-6 py-4 font-medium">Symptom</th>
                {role === 'Admin' && <th className="px-6 py-4 font-medium text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center text-slate-500">Loading history...</td></tr>
              ) : filteredReports.length === 0 ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center text-slate-500">No reports found matching filters.</td></tr>
              ) : (
                filteredReports.map((act) => (
                  <tr key={act.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">{new Date(act.created_at).toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{act.users?.full_name || 'Deleted User'}</div>
                      <div className="text-xs text-slate-500">{act.users?.role || 'Unknown'} via {act.reported_via}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{act.villages?.name || 'Unknown'}</div>
                      <div className="text-xs text-slate-500">{act.villages?.district}, {act.villages?.state}</div>
                      <span className="inline-block mt-1 text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                        {getRegion(act.villages?.state)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{act.age_group}</div>
                      <div className="text-xs text-slate-500">{act.gender}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-100">
                        {act.symptom}
                      </div>
                      {act.severity && (
                        <div className="text-xs text-slate-500 mt-1 capitalize">{act.severity} severity</div>
                      )}
                    </td>
                    {role === 'Admin' && (
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => handleDelete(act.id)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Report"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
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
