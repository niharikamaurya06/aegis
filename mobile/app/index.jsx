import React, { useState } from 'react';
import AppHeader from '../src/components/layout/AppHeader';
import MobileNav from '../src/components/layout/MobileNav';
import OverviewView from '../src/components/views/OverviewView';
import ImmunizeView from '../src/components/views/ImmunizeView';
import DetectView from '../src/components/views/DetectView';
import ReportView from '../src/components/views/ReportView';

export default function App() {
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="min-h-screen flex flex-col bg-[#070A12] text-[#F8FAFC] selection:bg-blue-600 selection:text-white pb-16 md:pb-0">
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
