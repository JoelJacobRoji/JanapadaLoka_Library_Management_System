// Supabase Edge Function: manage-librarians
// Creates, edits, deactivates and resets passwords for librarian accounts.
// Runs on Supabase with the service role key, which never reaches the browser.
// Only an active Head Librarian may call it.

import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';

const HEAD = 'Head Librarian';
const ROLES = [HEAD, 'Librarian'];
const BANNED = '876000h'; // about 100 years

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

class Problem extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const clean = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

async function allAuthUsers(admin: SupabaseClient): Promise<User[]> {
  const users: User[] = [];
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Problem(error.message, 500);
    users.push(...data.users);
    if (data.users.length < 1000) return users;
  }
}

async function authUserByEmail(admin: SupabaseClient, email: string) {
  const users = await allAuthUsers(admin);
  return users.find((u) => u.email?.toLowerCase() === email.toLowerCase()) ?? null;
}

async function staffById(admin: SupabaseClient, id: unknown) {
  const { data, error } = await admin.from('admins').select('*').eq('admin_id', id).maybeSingle();
  if (error) throw new Problem(error.message, 500);
  if (!data) throw new Problem('That librarian no longer exists.', 404);
  return data;
}

async function activeHeadCount(admin: SupabaseClient) {
  const { count, error } = await admin
    .from('admins')
    .select('admin_id', { count: 'exact', head: true })
    .eq('role', HEAD)
    .eq('is_active', true);
  if (error) throw new Problem(error.message, 500);
  return count ?? 0;
}

function checkPassword(password: string) {
  if (password.length < 8) throw new Problem('Passwords need at least 8 characters.');
}

function checkUsername(username: string) {
  if (!/^[a-z0-9._-]{3,32}$/i.test(username)) {
    throw new Problem('Usernames are 3 to 32 letters, numbers, dots, dashes or underscores.');
  }
}

async function usernameTaken(admin: SupabaseClient, username: string, exceptId?: number) {
  const { data, error } = await admin.from('admins').select('admin_id, username');
  if (error) throw new Problem(error.message, 500);
  return data.some((r) => r.username?.toLowerCase() === username.toLowerCase() && r.admin_id !== exceptId);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false, autoRefreshToken: false }
    });

    // Who is calling?
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: auth } = await admin.auth.getUser(jwt);
    if (!auth?.user?.email) throw new Problem('Your session has ended. Sign in again.', 401);

    const { data: staff, error: staffError } = await admin.from('admins').select('*');
    if (staffError) throw new Problem(staffError.message, 500);
    const me = staff.find((r) => r.email.toLowerCase() === auth.user.email!.toLowerCase());
    if (!me || me.is_active === false || me.role !== HEAD) {
      throw new Problem('Only the head librarian can manage librarian accounts.', 403);
    }

    const body = await req.json().catch(() => ({}));

    switch (body.action) {
      case 'list': {
        const users = await allAuthUsers(admin);
        const byEmail = new Map(users.map((u) => [u.email?.toLowerCase(), u]));
        const librarians = staff
          .sort((a, b) => a.full_name.localeCompare(b.full_name))
          .map((r) => {
            const u = byEmail.get(r.email.toLowerCase());
            return {
              admin_id: r.admin_id,
              full_name: r.full_name,
              username: r.username,
              email: r.email,
              role: r.role,
              is_active: r.is_active !== false,
              has_login: Boolean(u),
              last_sign_in_at: u?.last_sign_in_at ?? null,
              created_at: r.created_at,
              is_you: r.admin_id === me.admin_id
            };
          });
        return json({ librarians });
      }

      case 'create': {
        const full_name = clean(body.full_name);
        const username = clean(body.username).toLowerCase();
        const email = clean(body.email).toLowerCase();
        const role = ROLES.includes(body.role) ? body.role : 'Librarian';
        const password = typeof body.password === 'string' ? body.password : '';

        if (!full_name) throw new Problem('Enter the librarian’s full name.');
        checkUsername(username);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Problem('Enter a valid email address.');
        checkPassword(password);
        if (await usernameTaken(admin, username)) throw new Problem(`The username “${username}” is already taken.`);
        if (staff.some((r) => r.email.toLowerCase() === email)) {
          throw new Problem('A librarian with this email already exists.');
        }

        // Reuse a login that already exists for this email, otherwise create one.
        let user = await authUserByEmail(admin, email);
        let createdLogin = false;
        if (user) {
          const { error } = await admin.auth.admin.updateUserById(user.id, { password, ban_duration: 'none' });
          if (error) throw new Problem(error.message);
        } else {
          const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
          if (error) throw new Problem(error.message);
          user = data.user;
          createdLogin = true;
        }

        const { data: row, error } = await admin
          .from('admins')
          .insert({ full_name, username, email, role, is_active: true })
          .select()
          .single();
        if (error) {
          if (createdLogin && user) await admin.auth.admin.deleteUser(user.id);
          throw new Problem(error.message);
        }
        return json({ librarian: row });
      }

      case 'update': {
        const target = await staffById(admin, body.admin_id);
        const full_name = clean(body.full_name);
        const username = clean(body.username).toLowerCase();
        const role = ROLES.includes(body.role) ? body.role : target.role;

        if (!full_name) throw new Problem('Enter the librarian’s full name.');
        checkUsername(username);
        if (await usernameTaken(admin, username, target.admin_id)) {
          throw new Problem(`The username “${username}” is already taken.`);
        }
        if (target.role === HEAD && role !== HEAD && target.is_active !== false && (await activeHeadCount(admin)) <= 1) {
          throw new Problem('There must always be at least one active head librarian.');
        }

        const { data: row, error } = await admin
          .from('admins')
          .update({ full_name, username, role })
          .eq('admin_id', target.admin_id)
          .select()
          .single();
        if (error) throw new Problem(error.message);
        return json({ librarian: row });
      }

      case 'reset_password': {
        const target = await staffById(admin, body.admin_id);
        const password = typeof body.password === 'string' ? body.password : '';
        checkPassword(password);

        const user = await authUserByEmail(admin, target.email);
        if (user) {
          const { error } = await admin.auth.admin.updateUserById(user.id, { password });
          if (error) throw new Problem(error.message);
        } else {
          // No login yet for this staff record: create one with this password.
          const { error } = await admin.auth.admin.createUser({ email: target.email, password, email_confirm: true });
          if (error) throw new Problem(error.message);
        }
        return json({ ok: true });
      }

      case 'set_active': {
        const target = await staffById(admin, body.admin_id);
        const active = Boolean(body.active);

        if (!active) {
          if (target.admin_id === me.admin_id) throw new Problem('You can’t deactivate your own account.');
          if (target.role === HEAD && (await activeHeadCount(admin)) <= 1) {
            throw new Problem('There must always be at least one active head librarian.');
          }
        }

        const { error } = await admin.from('admins').update({ is_active: active }).eq('admin_id', target.admin_id);
        if (error) throw new Problem(error.message);

        const user = await authUserByEmail(admin, target.email);
        if (user) {
          const { error: banError } = await admin.auth.admin.updateUserById(user.id, {
            ban_duration: active ? 'none' : BANNED
          });
          if (banError) throw new Problem(banError.message);
        }
        return json({ ok: true });
      }

      default:
        throw new Problem('Unknown action.');
    }
  } catch (err) {
    const status = err instanceof Problem ? err.status : 500;
    return json({ error: err instanceof Error ? err.message : 'Something went wrong.' }, status);
  }
});
