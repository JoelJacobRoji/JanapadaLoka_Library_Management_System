import React, { useEffect, useState } from 'react';
import './App.css';
import CirculationLayout from './layouts/CirculationLayout';
import CirculationPortal from './pages/CirculationPortal';
import Librarians from './pages/Librarians';
import Login from './pages/Login';
import { authService } from './services/authService';

const pageFromHash = () => (window.location.hash === '#/librarians' ? 'librarians' : 'desk');

export default function App() {
  // undefined while the saved session is being checked, null when signed out
  const [staff, setStaff] = useState(undefined);
  const [page, setPage] = useState(pageFromHash);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    try {
      authService.currentStaff().then((s) => active && setStaff(s)).catch(() => active && setStaff(null));
      unsubscribe = authService.onSignOut(() => setStaff(null));
    } catch {
      setStaff(null);
    }
    const onHash = () => setPage(pageFromHash());
    window.addEventListener('hashchange', onHash);
    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  if (staff === undefined) {
    return <div className="min-h-screen bg-paper" aria-busy="true" />;
  }

  if (!staff) {
    return <Login onSignedIn={setStaff} />;
  }

  const refreshStaff = () => authService.currentStaff().then(setStaff).catch(() => {});

  return (
    <CirculationLayout staff={staff} page={page} onSignOut={() => authService.signOut()}>
      {page === 'librarians' ? (
        <Librarians staff={staff} onSelfChanged={refreshStaff} />
      ) : (
        <CirculationPortal staff={staff} />
      )}
    </CirculationLayout>
  );
}
