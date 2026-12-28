import React, { useEffect, useState } from 'react';
import './App.css';
import CirculationLayout from './layouts/CirculationLayout';
import CirculationPortal from './pages/CirculationPortal';
import Login from './pages/Login';
import { authService } from './services/authService';

export default function App() {
  // undefined while the saved session is being checked, null when signed out
  const [staff, setStaff] = useState(undefined);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    try {
      authService.currentStaff().then((s) => active && setStaff(s)).catch(() => active && setStaff(null));
      unsubscribe = authService.onSignOut(() => setStaff(null));
    } catch {
      setStaff(null);
    }
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  if (staff === undefined) {
    return <div className="min-h-screen bg-paper" aria-busy="true" />;
  }

  if (!staff) {
    return <Login onSignedIn={setStaff} />;
  }

  return (
    <CirculationLayout staff={staff} onSignOut={() => authService.signOut()}>
      <CirculationPortal staff={staff} />
    </CirculationLayout>
  );
}
