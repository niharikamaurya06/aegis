import React, { useState } from 'react';
import AppHeader from './components/layout/AppHeader';
import MobileNav from './components/layout/MobileNav';
import OverviewView from './components/views/OverviewView';
import ImmunizeView from './components/views/ImmunizeView';
import DetectView from './components/views/DetectView';
import ReportView from './components/views/ReportView';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="min-h-screen flex flex-col bg-[#070A12] text-[#F8FAFC] selection:bg-[#6366F1] selection:text-white pb-16 md:pb-0">
      <AppHeader activeTab={activeTab} onNavigate={setActiveTab} />
      
      <main className="flex-1 flex flex-col">
        {activeTab === 'overview' && <OverviewView onNavigate={setActiveTab} />}
        {activeTab === 'immunize' && <ImmunizeView />}
        {activeTab === 'detect' && <DetectView onNavigateReport={() => setActiveTab('report')} />}
        {activeTab === 'report' && <ReportView />}
      </main>

      <MobileNav activeTab={activeTab} onNavigate={setActiveTab} />
    </div>
  );
}

