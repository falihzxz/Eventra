import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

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
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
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
          <Route path="/me/tickets" element={<MyTicketsPage />} />

          <Route path="/dashboard" element={<OrganizerDashboardPage />} />
          <Route path="/dashboard/events/new" element={<EventFormPage />} />
          <Route path="/dashboard/events/:id/edit" element={<EventFormPage />} />
          <Route path="/dashboard/events/:id/participants" element={<ParticipantsPage />} />
          <Route path="/dashboard/events/:id/checkin" element={<CheckInPage />} />

          <Route path="/admin" element={<AdminPage />} />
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
