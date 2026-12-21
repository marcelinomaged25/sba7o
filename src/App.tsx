import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SetupPage } from './pages/SetupPage';
import { HostPage } from './pages/HostPage';
import { ScreenPage } from './pages/ScreenPage';
import { EditorPage } from './pages/EditorPage';
import { EndPage } from './pages/EndPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SetupPage />} />
        <Route path="/host" element={<HostPage />} />
        <Route path="/screen" element={<ScreenPage />} />
        <Route path="/editor" element={<EditorPage />} />
        <Route path="/end" element={<EndPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
