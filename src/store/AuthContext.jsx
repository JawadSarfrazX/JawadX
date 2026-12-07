import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { isSupabaseConfigured, supabase, supabaseConfigError } from "../services/supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { id, email, name, role, avatar }
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (session) => {
    if (!session || !supabase) {
      setUser(null);
      return;
    }

    let { data, error } = await supabase
      .from("profiles")
      .select("full_name, role")
      .eq("id", session.user.id)
      .maybeSingle();

    // Signup ke baad trigger ko complete hone ke liye short retry
    if (!data && !error) {
      await new Promise((r) => setTimeout(r, 500));
      const retry = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", session.user.id)
        .maybeSingle();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      console.error("Profile load error:", error);
      setUser(null);
      return;
    }

    const meta = session.user.user_metadata || {};
    const role = data?.role || (meta.requested_role === "teacher" ? "teacher" : "student");
    const name = data?.full_name || meta.full_name || session.user.email?.split("@")[0] || "User";

    setUser({
      id: session.user.id,
      email: session.user.email,
      name,
      role,
      avatar: `https://i.pravatar.cc/80?u=${session.user.id}`,
    });
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    supabase.auth
      .getSession()
      .then(({ data }) => loadProfile(data.session))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      loadProfile(session);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const login = async (email, password) => {
    if (!supabase) throw new Error(supabaseConfigError);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  // Returns true agar email confirmation chahiye
  const signup = async ({ name, role, email, password, dept, semester }) => {
    if (!supabase) throw new Error(supabaseConfigError);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          requested_role: role,
          dept,
          semester: String(semester),
        },
      },
    });
    if (error) throw error;
    return !data.session;
  };

  const logout = () => supabase?.auth.signOut();

  const refreshProfile = async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    await loadProfile(data.session);
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="grid min-h-screen place-items-center bg-stone-100 p-6 dark:bg-[#0e0e12]">
        <div className="max-w-md rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-xl dark:border-white/10 dark:bg-[#17171d]">
          <h1 className="text-lg font-extrabold text-ink dark:text-white">Configuration Required</h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">{supabaseConfigError}</p>
          <p className="mt-3 rounded-xl bg-stone-100 p-3 text-left font-mono text-xs text-stone-700 dark:bg-white/5 dark:text-stone-300">
            VITE_SUPABASE_URL=...{"\n"}
            VITE_SUPABASE_ANON_KEY=...
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-stone-500">Loading...</div>;
  }

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
