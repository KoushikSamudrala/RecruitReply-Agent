import React, { useState } from 'react';
import { AppView } from './types';
import { PlanView } from './components/PlanView';
import { Dashboard } from './components/Dashboard';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>('plan');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {currentView === 'plan' && (
        <PlanView onApprove={() => setCurrentView('dashboard')} />
      )}
      
      {currentView === 'dashboard' && (
        <Dashboard />
      )}
    </div>
  );
};

export default App;