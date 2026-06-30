import { StrictMode } from 'react';

import { createRoot } from 'react-dom/client';

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import RequireAuth from './components/RequireAuth';

import { AppProvider } from './context/AppContext';

import HomePage from './pages/HomePage';

import LoginPage from './pages/LoginPage';

import PetDetailPage from './pages/PetDetailPage';

import './index.css';



createRoot(document.getElementById('root')!).render(

  <StrictMode>

    <AppProvider>

      <BrowserRouter>

        <Routes>

          <Route path="/login" element={<LoginPage />} />

          <Route element={<RequireAuth />}>

            <Route path="/" element={<HomePage />} />

            <Route path="/pet/:id" element={<PetDetailPage />} />

          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>

      </BrowserRouter>

    </AppProvider>

  </StrictMode>

);

