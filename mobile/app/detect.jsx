import React, { useState } from 'react';
import AppHeader from '../src/components/layout/AppHeader';
import MobileNav from '../src/components/layout/MobileNav';
import DetectView from '../src/components/views/DetectView';

export default function DetectScreen() {
  const [activeTab, setActiveTab] = useState('detect');

  return (
    <div className="min-h-screen flex flex-col bg-[#070A12] text-[#F8FAFC] selection:bg-blue-600 selection:text-white pb-16 md:pb-0">
      <AppHeader activeTab={activeTab} onNavigate={setActiveTab} />
      <main className="flex-1 flex flex-col">
        <DetectView onNavigateReport={() => setActiveTab('report')} />
      </main>
      <MobileNav activeTab={activeTab} onNavigate={setActiveTab} />
    </div>
  );
}
