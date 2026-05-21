import { createClient } from "@supabase/supabase-js";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.SEED_TEST_EMAIL ?? "traveler@example.com";
const password = process.env.SEED_TEST_PASSWORD ?? "FlightDemo123!";

if (!supabaseUrl || !serviceRoleKey) {
  console.error(
    "Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before seeding the test user.",
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const { data: users, error: listError } =
  await supabase.auth.admin.listUsers();

if (listError) {
  console.error(listError.message);
  process.exit(1);
}

const existing = users.users.find((user) => user.email === email);

if (existing) {
  console.log(`Test user already exists: ${email}`);
  process.exit(0);
}

const { error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});

if (error) {
  console.error(error.message);
  process.exit(1);
}

console.log(`Created test user: ${email}`);
