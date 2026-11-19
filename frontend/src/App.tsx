import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '@/components/layout/MainLayout';
import { OverviewPage } from '@/pages/OverviewPage';
import { MapPage } from '@/pages/MapPage';
import { VideosPage } from '@/pages/VideosPage';
import { JobsPage } from '@/pages/JobsPage';
import { ObservationsPage } from '@/pages/ObservationsPage';
import { ComplaintsPage } from '@/pages/ComplaintsPage';
import { EscalationsPage } from '@/pages/EscalationsPage';
import { SettingsPage } from '@/pages/SettingsPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MainLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="map" element={<MapPage />} />
          <Route path="videos" element={<VideosPage />} />
          <Route path="jobs" element={<JobsPage />} />
          <Route path="observations" element={<ObservationsPage />} />
          <Route path="complaints" element={<ComplaintsPage />} />
          <Route path="escalations" element={<EscalationsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
