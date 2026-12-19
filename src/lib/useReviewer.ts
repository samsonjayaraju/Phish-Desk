import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';

/** Redirects to /review/login when there's no Supabase session. */
export function useReviewer() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const nav = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (!data.session) nav('/review/login', { replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [nav]);
  return session;
}

export async function logout() {
  await supabase.auth.signOut();
}
