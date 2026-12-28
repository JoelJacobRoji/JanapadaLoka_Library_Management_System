import { getSupabaseClient } from './supabaseClient';

const client = () => {
  const c = getSupabaseClient();
  if (!c) throw new Error('The catalogue database is not configured. Add the Supabase URL and key to .env.');
  return c;
};

/* Find the staff record for a signed-in user, or null if they aren't staff. */
async function loadStaff(user) {
  if (!user?.email) return null;
  const { data, error } = await client()
    .from('admins')
    .select('*')
    .ilike('email', user.email)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data && data.is_active === false) return null;
  return data;
}

export const authService = {
  /* Sign in with a username (or an email address) and password. */
  async signIn(username, password) {
    const name = username.trim();
    let email = name;

    if (!name.includes('@')) {
      const { data, error } = await client().rpc('staff_login_email', { p_username: name });
      if (error) {
        if (/staff_login_email/.test(error.message)) {
          throw new Error('Sign-in isn’t set up on the database yet. Run supabase_auth.sql in the Supabase SQL editor.');
        }
        throw new Error(error.message);
      }
      if (!data) throw new Error('That username and password don’t match a staff account.');
      email = data;
    }

    const { data, error } = await client().auth.signInWithPassword({ email, password });
    if (error) {
      if (/invalid login credentials/i.test(error.message)) {
        throw new Error('That username and password don’t match a staff account.');
      }
      if (/email not confirmed/i.test(error.message)) {
        throw new Error('This account hasn’t been confirmed yet. Confirm the user in Supabase, then try again.');
      }
      throw new Error(error.message);
    }

    const staff = await loadStaff(data.user);
    if (!staff) {
      await client().auth.signOut();
      throw new Error('This account isn’t on the library staff list.');
    }
    return staff;
  },

  /* The staff member for a saved session, or null. */
  async currentStaff() {
    const { data } = await client().auth.getSession();
    if (!data.session) return null;
    try {
      return await loadStaff(data.session.user);
    } catch {
      return null;
    }
  },

  onSignOut(callback) {
    const { data } = client().auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') callback();
    });
    return () => data.subscription.unsubscribe();
  },

  async signOut() {
    await client().auth.signOut();
  }
};
