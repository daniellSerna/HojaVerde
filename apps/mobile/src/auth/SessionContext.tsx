import type { AuthSession } from "@hojaverde/contracts";
import { createContext, PropsWithChildren, useContext, useState } from "react";

type Session = {
  accessToken: string;
  user: AuthSession["user"];
};

type SessionContextValue = {
  session: Session | null;
  signIn: (value: AuthSession) => void;
  signOut: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);

  return (
    <SessionContext.Provider
      value={{
        session,
        signIn: ({ accessToken, user }) => setSession({ accessToken, user }),
        signOut: () => setSession(null),
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) {
    throw new Error("useSession debe usarse dentro de SessionProvider.");
  }
  return value;
}
