import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { authApi, tokenStore } from '../services/api';

const AuthContext = createContext(null);

function normalizeRoles(roles) {
  if (!Array.isArray(roles)) {
    return [];
  }

  return roles.map((role) =>
    String(role).replace(/^ROLE_/, '')
  );
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => tokenStore.user());

  const [roles, setRoles] = useState(() =>
    normalizeRoles(tokenStore.user()?.roles)
  );

  const [loading, setLoading] = useState(
    Boolean(tokenStore.get())
  );

  // Prevent older authentication requests from
  // overwriting newer authentication state.
  const requestVersion = useRef(0);

  async function refreshUser() {
    const currentVersion = ++requestVersion.current;

    if (!tokenStore.get()) {
      setUser(null);
      setRoles([]);
      setLoading(false);
      return null;
    }

    try {
      const profile = await authApi.me();

      // Ignore outdated responses.
      if (
        currentVersion !== requestVersion.current ||
        !tokenStore.get()
      ) {
        return null;
      }

      const nextUser = {
        ...(tokenStore.user() || {}),
        ...profile,
      };

      localStorage.setItem(
        'shopease_user',
        JSON.stringify(nextUser)
      );

      setUser(nextUser);
      setRoles(normalizeRoles(profile.roles));

      return nextUser;

    } catch (error) {

      // Ignore errors from outdated requests.
      if (currentVersion !== requestVersion.current) {
        return null;
      }

      if (
        /401|unauthorized|token/i.test(error.message)
      ) {
        tokenStore.clear();
      }

      setUser(tokenStore.user());

      setRoles(
        normalizeRoles(tokenStore.user()?.roles)
      );

      return null;

    } finally {

      if (currentVersion === requestVersion.current) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    refreshUser();

    function handleAuthChange() {
      const storedUser = tokenStore.user();

      setUser(storedUser);
      setRoles(normalizeRoles(storedUser?.roles));

      if (tokenStore.get()) {
        refreshUser();
      } else {
        // Invalidate any unfinished profile request.
        requestVersion.current++;

        setUser(null);
        setRoles([]);
        setLoading(false);
      }
    }

    window.addEventListener(
      'shopease-auth-change',
      handleAuthChange
    );

    return () => {
      window.removeEventListener(
        'shopease-auth-change',
        handleAuthChange
      );

      requestVersion.current++;
    };
  }, []);

  const value = useMemo(
    () => ({
      user,

      roles,

      loading,

      isAuthenticated: Boolean(tokenStore.get()),

      hasRole: (...expectedRoles) =>
        expectedRoles.some((role) =>
          roles.includes(
            String(role).replace(/^ROLE_/, '')
          )
        ),

      refreshUser,

      logout: () => {
        requestVersion.current++;

        authApi.logout();

        setUser(null);
        setRoles([]);
        setLoading(false);
      },
    }),
    [user, roles, loading]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within AuthProvider'
    );
  }

  return context;
}