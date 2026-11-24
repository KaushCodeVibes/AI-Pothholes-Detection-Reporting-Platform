import React from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { DevelopmentNotice } from '../common/DevelopmentNotice';
import { ErrorBoundary } from '../common/ErrorBoundary';

export const MainLayout: React.FC = () => {
  return (
    <div className="flex min-h-screen bg-[#07070b] font-sans antialiased text-slate-100 relative overflow-hidden">
      {/* Ambient background glows */}
      <div className="fixed top-0 left-1/4 w-[600px] h-[350px] bg-purple-600/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="fixed bottom-10 right-10 w-[500px] h-[500px] bg-indigo-600/5 rounded-full blur-[160px] pointer-events-none" />

      {/* Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative z-10">
        {/* Development Mode Notice Banner */}
        <DevelopmentNotice />

        {/* Dynamic Page Outlet */}
        <main className="flex-1 overflow-y-auto">
          <ErrorBoundary sectionTitle="Console Page Error">
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
};
