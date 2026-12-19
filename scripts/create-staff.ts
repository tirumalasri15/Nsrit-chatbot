import 'dotenv/config';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

type StaffRole = 'staff' | 'coe';

function parseArgs(argv: string[]): { email?: string; name?: string; role?: string } {
  const result: { email?: string; name?: string; role?: string } = {};

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--email' && i + 1 < argv.length) {
      result.email = argv[++i];
    } else if (arg.startsWith('--email=')) {
      result.email = arg.slice('--email='.length);
    } else if (arg === '--name' && i + 1 < argv.length) {
      result.name = argv[++i];
    } else if (arg.startsWith('--name=')) {
      result.name = arg.slice('--name='.length);
    } else if (arg === '--role' && i + 1 < argv.length) {
      result.role = argv[++i];
    } else if (arg.startsWith('--role=')) {
      result.role = arg.slice('--role='.length);
    }
  }

  return result;
}

function generateTempPassword(): string {
  return `${crypto.randomBytes(12).toString('base64url')}!9a`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const email = args.email?.trim().toLowerCase();
  const fullName = args.name?.trim();
  const role = args.role?.trim().toLowerCase() as StaffRole | undefined;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error('Usage: npx tsx scripts/create-staff.ts --email <email> --name "<Full Name>" --role staff|coe');
    process.exit(1);
  }
  if (!fullName) {
    console.error('Error: --name is required.');
    process.exit(1);
  }
  if (role !== 'staff' && role !== 'coe') {
    console.error('Error: --role must be either "staff" or "coe".');
    process.exit(1);
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const tempPassword = generateTempPassword();

  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: {
      full_name: fullName,
    },
  });

  if (createError || !created?.user) {
    console.error('Failed to create user:', createError?.message || 'Unknown error');
    process.exit(1);
  }

  const { error: profileError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: created.user.id,
        full_name: fullName,
        email,
        role,
        active: true,
      },
      { onConflict: 'id' }
    );

  if (profileError) {
    console.error('User created in auth, but failed to update profile role:', profileError.message);
    process.exit(1);
  }

  console.log(`Created ${role.toUpperCase()} account:`);
  console.log(`- ID: ${created.user.id}`);
  console.log(`- Email: ${email}`);
  console.log(`- Name: ${fullName}`);
  console.log(`- Role: ${role}`);
  console.log(`- Temporary Password (shown once): ${tempPassword}`);
}

main().catch((err) => {
  console.error('Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
