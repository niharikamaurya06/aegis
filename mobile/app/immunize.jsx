import React, { useState } from 'react';
import AppHeader from '../src/components/layout/AppHeader';
import MobileNav from '../src/components/layout/MobileNav';
import ImmunizeView from '../src/components/views/ImmunizeView';

export default function ImmunizeScreen() {
  const [activeTab, setActiveTab] = useState('immunize');

  return (
    <div className="min-h-screen flex flex-col bg-[#070A12] text-[#F8FAFC] selection:bg-blue-600 selection:text-white pb-16 md:pb-0">
      <AppHeader activeTab={activeTab} onNavigate={setActiveTab} />
      <main className="flex-1 flex flex-col">
        <ImmunizeView />
      </main>
      <MobileNav activeTab={activeTab} onNavigate={setActiveTab} />
    </div>
  );
}
