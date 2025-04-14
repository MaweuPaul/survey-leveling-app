import React, { useState } from 'react';
import { createContext } from 'react';

export const UserContext = createContext(null);

export const userProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  return (
    <UserContext.Provider value={{ user, setUser }}>
      {children}
    </UserContext.Provider>
  );
};
