import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import ExplorePage from './pages/ExplorePage';
import EventDetailPage from './pages/EventDetailPage';
import OrgProfilePage from './pages/OrgProfilePage';
import AuthPage from './pages/AuthPage';
import MyTicketsPage from './pages/MyTicketsPage';
import OrganizerDashboardPage from './pages/OrganizerDashboardPage';
import EventFormPage from './pages/EventFormPage';
import ParticipantsPage from './pages/ParticipantsPage';
import CheckInPage from './pages/CheckInPage';
import AdminPage from './pages/AdminPage';
import StatusPage from './pages/StatusPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  const { dataMode, syncLiveData } = useApp();
  useEffect(() => {
    window.scrollTo(0, 0);
    if (dataMode === 'api') {
      syncLiveData();
    }
  }, [pathname, dataMode, syncLiveData]);
  return null;
}

function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-white text-charcoal">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/events" element={<ExplorePage />} />
          <Route path="/events/:slug" element={<EventDetailPage />} />
          <Route path="/orgs/:slug" element={<OrgProfilePage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route
            path="/me/tickets"
            element={
              <ProtectedRoute>
                <MyTicketsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                <OrganizerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/events/new"
            element={
              <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                <EventFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/events/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                <EventFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/events/:id/participants"
            element={
              <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                <ParticipantsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/events/:id/checkin"
            element={
              <ProtectedRoute allowedRoles={['organizer', 'admin']}>
                <CheckInPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminPage />
              </ProtectedRoute>
            }
          />
          <Route path="/status" element={<StatusPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppLayout />
      </BrowserRouter>
    </AppProvider>
  );
}
