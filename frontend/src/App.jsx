import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './lib/supabaseClient';

import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import AshaForm from './pages/AshaForm';
import AdminPanel from './pages/AdminPanel';
import SymptomHistory from './pages/SymptomHistory';
import AISystem from './pages/AISystem';
import Patients from './pages/Patients';

export default function App() {
  const [session, setSession] = useState(null);
  const [role, setRole] = useState(null);
  const [fullName, setFullName] = useState('');
  const [assignedPincodes, setAssignedPincodes] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchUserData(session.user.id);
      else setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        setLoading(true);
        fetchUserData(session.user.id);
      } else {
        setRole(null);
        setFullName('');
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserData = async (userId) => {
    try {
      const { data } = await supabase.from('users').select('role, full_name, pincode, assigned_district').eq('id', userId).single();
      setRole(data?.role || 'ASHA');
      setFullName(data?.full_name || '');
      setAssignedPincodes(data?.pincode || data?.assigned_district || '');
    } catch (error) {
      console.error("Error fetching role:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center">Loading MediSentinel...</div>;
  }

  return (
    <Router>
      <Routes>
        {/* Public Route */}
        <Route path="/login" element={!session ? <Login /> : <Navigate to="/" replace />} />
        
        {/* Protected Routes */}
        <Route element={session ? <Layout session={session} role={role} fullName={fullName} /> : <Navigate to="/login" replace />}>
          <Route path="/" element={
             // Role-based redirect root
             !role ? <div className="p-8 text-center text-slate-500">Loading dashboard...</div> : 
             role === 'ASHA' ? <Navigate to="/asha" replace /> :
             <Navigate to="/dashboard" replace />
          } />
          
          <Route path="/dashboard" element={
            !role ? <div className="p-8 text-center text-slate-500">Loading dashboard...</div> : 
            ['Doctor', 'Official', 'Admin'].includes(role) ? <Dashboard role={role} userId={session?.user?.id} assignedPincodes={assignedPincodes} /> : <Navigate to="/" replace />
          } />

          <Route path="/symptom-history" element={
            !role ? <div className="p-8 text-center text-slate-500">Loading history...</div> : 
            ['Doctor', 'Official', 'Admin'].includes(role) ? <SymptomHistory role={role} userId={session?.user?.id} /> : <Navigate to="/" replace />
          } />
          
          <Route path="/patients" element={
            !role ? <div className="p-8 text-center text-slate-500">Loading...</div> : 
            ['ASHA', 'Admin'].includes(role) ? <Patients session={session} /> : <Navigate to="/" replace />
          } />

          <Route path="/asha" element={
            !role ? <div className="p-8 text-center text-slate-500">Loading...</div> : 
            ['ASHA', 'Admin'].includes(role) ? <AshaForm /> : <Navigate to="/" replace />
          } />
          
          <Route path="/admin" element={
            !role ? <div className="p-8 text-center text-slate-500">Loading admin...</div> :
            role === 'Admin' ? <AdminPanel /> : <Navigate to="/" replace />
          } />

          <Route path="/ai-system" element={
            !role ? <div className="p-8 text-center text-slate-500">Loading AI system...</div> :
            role === 'Admin' ? <AISystem /> : <Navigate to="/" replace />
          } />
        </Route>
      </Routes>
    </Router>
  );
}

// Updated by Harshika
