import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Activity, LogOut, Globe, User, Map as MapIcon, FileText, Settings, List, Users } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import OutbreakBanner from './OutbreakBanner';

export default function Layout({ session, role, fullName }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const handleLangChange = (e) => {
    i18n.changeLanguage(e.target.value);
  };

  const NavItem = ({ to, icon: Icon, label, show }) => {
    if (!show) return null;
    const isActive = location.pathname === to;
    return (
      <button
        onClick={() => navigate(to)}
        className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${isActive ? 'bg-blue-50 text-blue-700 font-medium shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
      >
        <Icon className="w-5 h-5" />
        <span>{label}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-8">
              <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
                <div className="bg-blue-600 p-2 rounded-xl shadow-blue-500/20 shadow-lg">
                  <Activity className="h-6 w-6 text-white" />
                </div>
                <span className="text-xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent tracking-tight">
                  {t('title', 'MediSentinel')}
                </span>
              </div>
              
              <div className="hidden md:flex space-x-2">
                <NavItem to="/dashboard" icon={MapIcon} label={t('nav_dashboard', 'Dashboard')} show={['Doctor', 'Official', 'Admin'].includes(role)} />
                <NavItem to="/symptom-history" icon={List} label={t('nav_symptom_history', 'Symptom History')} show={['Doctor', 'Official', 'Admin'].includes(role)} />
                <NavItem to="/patients" icon={Users} label="Patients" show={['ASHA', 'Admin'].includes(role)} />
                <NavItem to="/asha" icon={FileText} label={t('nav_report_symptoms', 'Report Symptoms')} show={['ASHA', 'Admin'].includes(role)} />
                <NavItem to="/admin" icon={Settings} label={t('nav_admin_panel', 'User Control')} show={role === 'Admin'} />
                <NavItem to="/ai-system" icon={Activity} label={t('nav_ai_system', 'AI System')} show={role === 'Admin'} />
              </div>
            </div>

            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2 bg-slate-100 px-3 py-1.5 rounded-full">
                <Globe className="h-4 w-4 text-slate-500" />
                <select
                  onChange={handleLangChange}
                  value={i18n.language}
                  className="bg-transparent text-sm font-medium text-slate-700 outline-none cursor-pointer border-none p-0 focus:ring-0"
                >
                  <option value="en">English</option>
                  <option value="hi">हिन्दी</option>
                  <option value="ta">தமிழ்</option>
                  <option value="te">తెలుగు</option>
                </select>
              </div>
              
              {session && (
                <div className="flex items-center space-x-4 border-l border-slate-200 pl-6">
                  <div className="flex items-center space-x-3 text-slate-700">
                    <div className="bg-blue-100 text-blue-600 p-2 rounded-full">
                      <User className="h-5 w-5" />
                    </div>
                    <div className="hidden sm:flex sm:flex-col sm:items-start leading-tight">
                      <span className="font-bold text-sm tracking-tight">{fullName || role}</span>
                      {fullName && <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">{role}</span>}
                    </div>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="text-slate-500 hover:text-red-600 transition-colors p-2 rounded-full hover:bg-red-50"
                    title="Logout"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-500">
        {role === 'ASHA' && <OutbreakBanner />}
        <Outlet />
      </main>
    </div>
  );
}

// Updated by Harshika
