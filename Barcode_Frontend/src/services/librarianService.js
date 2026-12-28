import { getSupabaseClient } from './supabaseClient';

const FUNCTION = 'manage-librarians';

async function call(action, payload = {}) {
  const client = getSupabaseClient();
  if (!client) throw new Error('The catalogue database is not configured.');

  const { data, error } = await client.functions.invoke(FUNCTION, { body: { action, ...payload } });

  if (error) {
    // The function answered with an error message of its own
    if (error.context && typeof error.context.json === 'function') {
      let message = '';
      try {
        message = (await error.context.json())?.error || '';
      } catch {
        /* not JSON */
      }
      if (error.context.status === 404 && !message) {
        throw new Error('Account management isn’t set up yet. Deploy the manage-librarians Edge Function in Supabase.');
      }
      if (message) throw new Error(message);
    }
    if (/failed to send|failed to fetch/i.test(error.message)) {
      throw new Error(
        'Couldn’t reach the account service. Check that the manage-librarians Edge Function is deployed and the database is online.'
      );
    }
    throw new Error(error.message);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

export const librarianService = {
  list: async () => (await call('list')).librarians,
  create: (fields) => call('create', fields),
  update: (fields) => call('update', fields),
  resetPassword: (admin_id, password) => call('reset_password', { admin_id, password }),
  setActive: (admin_id, active) => call('set_active', { admin_id, active })
};

/* A readable temporary password: no look-alike characters. */
export function generatePassword(length = 12) {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}
