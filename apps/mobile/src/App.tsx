import React from 'react';
import { StatusBar } from 'react-native';
import { AppNavigator } from './navigation';

/**
 * RESQ Mobile App — Root component.
 * Phase 0: Auth flow (Splash → Phone → OTP → Home → Profile).
 */
const App: React.FC = () => {
  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0F1419" />
      <AppNavigator />
    </>
  );
};

export default App;
