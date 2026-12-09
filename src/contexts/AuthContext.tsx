/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState } from 'react';
import { localDb } from '../lib/localDb';
import { UserProfile, UserRole } from '../types';

interface PublicUser {
  uid: string;
  email: string;
  displayName?: string;
}

interface AuthContextType {
  user: PublicUser;
  profile: UserProfile;
  loading: boolean;
  isAdmin: boolean;
  isSupervisor: boolean;
  switchProfile: (uid: string) => void;
  refreshProfile: () => void;
}

const initialProfile = localDb.getActiveProfile();

const AuthContext = createContext<AuthContextType>({
  user: {
    uid: initialProfile.uid,
    email: initialProfile.email,
    displayName: initialProfile.name,
  },
  profile: initialProfile,
  loading: false,
  isAdmin: initialProfile.role === UserRole.ADMIN,
  isSupervisor:
    initialProfile.role === UserRole.SUPERVISOR ||
    initialProfile.role === UserRole.SUPERVISION_DIRECTOR,
  switchProfile: () => {},
  refreshProfile: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<UserProfile>(() => localDb.getActiveProfile());

  const switchProfile = (uid: string) => {
    const nextProfile = localDb.setActiveProfile(uid);
    setProfile(nextProfile);
  };

  const refreshProfile = () => {
    setProfile(localDb.getActiveProfile());
  };

  const user: PublicUser = {
    uid: profile.uid,
    email: profile.email,
    displayName: profile.name,
  };

  const isAdmin = profile.role === UserRole.ADMIN;
  const isSupervisor =
    profile.role === UserRole.SUPERVISOR ||
    profile.role === UserRole.SUPERVISION_DIRECTOR;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading: false,
        isAdmin,
        isSupervisor,
        switchProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
