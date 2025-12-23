import { useState, useEffect } from 'react';
import { supabase } from './lib/supabaseClient';
import { ShiftAuth } from './components/ShiftAuth';
import { ShiftForm } from './components/ShiftForm';
import { ShiftHistory } from './components/ShiftHistory';
import { AdminUserForm } from './components/AdminUserForm';
import { LogOut, UserPlus, X } from 'lucide-react';

import type { Session } from '@supabase/supabase-js';

interface Profile {
  role?: string;
  [key: string]: unknown;
}

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshHistory, setRefreshHistory] = useState(0);
  const [showAdminForm, setShowAdminForm] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else {
        setUserProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (!error && data) {
        setUserProfile(data);
      }
    } catch (error) {
      console.error("Error fetching profile", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setShowAdminForm(false);
    setUserProfile(null);
  };

  const handleFormSuccess = () => {
    setRefreshHistory((prev) => prev + 1);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!session) {
    return <ShiftAuth />;
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-md mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-gray-900">Shift Handover</h1>

          <div className="flex items-center gap-2">

            {/* Only Admins/Owners can register new employees */}
            {(userProfile?.role === 'owner' || userProfile?.role === 'admin') && (
              <button
                onClick={() => setShowAdminForm(!showAdminForm)}
                className={`p-2 rounded-lg transition-colors ${showAdminForm ? 'bg-blue-50 text-blue-600' : 'text-gray-500 hover:text-blue-600'}`}
                title="Register Employee"
              >
                {showAdminForm ? <X className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
              </button>
            )}

            <button
              onClick={handleLogout}
              className="text-gray-500 hover:text-red-600 transition-colors p-2"
              title="Sign Out"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6">
        <ShiftForm onSuccess={handleFormSuccess} />
        <ShiftHistory refreshTrigger={refreshHistory} />
      </main>

      {showAdminForm && (
        <AdminUserForm onClose={() => setShowAdminForm(false)} />
      )}
    </div>
  );
}

export default App;
