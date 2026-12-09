/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Shell } from './components/layout/Shell';
import { Dashboard } from './pages/Dashboard';
import { TeachersPage } from './pages/TeachersPage';
import { EvaluationsPage } from './pages/EvaluationsPage';
import { UsersPage } from './pages/UsersPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { PrintSettingsPage } from './pages/PrintSettingsPage';
import { UserRole } from './types';
import { Toaster } from 'react-hot-toast';
import { motion, AnimatePresence } from 'motion/react';
import { RealtimeNotifications } from './components/RealtimeNotifications';

const AppContent: React.FC = () => {
  const { profile } = useAuth();
  const [activeSection, setActiveSection] = useState(() => {
    if (
      profile?.role === UserRole.SCHOOL_DIRECTOR ||
      profile?.role === UserRole.SCHOOL_VICE_PRINCIPAL ||
      profile?.role === UserRole.SUPERVISOR
    ) {
      return 'evaluations';
    }
    return 'dashboard';
  });
  const [sectionParams, setSectionParams] = useState<any>(null);

  const handleSectionChange = (section: string, params?: any) => {
    setActiveSection(section);
    setSectionParams(params || null);
  };

  useEffect(() => {
    const handleNavigate = (e: any) => {
      const { detail } = e;
      if (typeof detail === 'string') {
        setActiveSection(detail);
      } else if (detail && detail.section) {
        setActiveSection(detail.section);
        setSectionParams(detail.params);
      }
    };
    window.addEventListener('navigate', handleNavigate);
    return () => window.removeEventListener('navigate', handleNavigate);
  }, []);

  const renderContent = () => {
    const role = profile?.role;

    switch (activeSection) {
      case 'dashboard':
        if (role === UserRole.ADMIN || role === UserRole.SUPERVISION_DIRECTOR)
          return <Dashboard onNavigate={handleSectionChange} />;
        return <EvaluationsPage initialParams={sectionParams} onNavigate={handleSectionChange} />;
      case 'teachers':
        if (role === UserRole.ADMIN || role === UserRole.SUPERVISION_DIRECTOR)
          return <TeachersPage onNavigate={handleSectionChange} />;
        return <EvaluationsPage initialParams={sectionParams} onNavigate={handleSectionChange} />;
      case 'evaluations':
        return <EvaluationsPage initialParams={sectionParams} onNavigate={handleSectionChange} />;
      case 'users':
        if (role === UserRole.ADMIN) return <UsersPage />;
        return <EvaluationsPage initialParams={sectionParams} onNavigate={handleSectionChange} />;
      case 'reports':
        if (role === UserRole.ADMIN || role === UserRole.SUPERVISION_DIRECTOR)
          return <ReportsPage />;
        return <EvaluationsPage initialParams={sectionParams} onNavigate={handleSectionChange} />;
      case 'settings':
        if (role === UserRole.ADMIN) return <SettingsPage />;
        return <EvaluationsPage initialParams={sectionParams} onNavigate={handleSectionChange} />;
      case 'printSettings':
        if (role === UserRole.ADMIN) return <PrintSettingsPage />;
        return <EvaluationsPage initialParams={sectionParams} onNavigate={handleSectionChange} />;
      default:
        return <Dashboard onNavigate={handleSectionChange} />;
    }
  };

  return (
    <Shell activeSection={activeSection} onSectionChange={handleSectionChange}>
      <Toaster position="top-center" reverseOrder={false} />
      <AnimatePresence mode="wait">
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 10 }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="h-full"
        >
          {renderContent()}
        </motion.div>
      </AnimatePresence>
    </Shell>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <RealtimeNotifications />
      <AppContent />
    </AuthProvider>
  );
}
