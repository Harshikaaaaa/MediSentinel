const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
dotenv.config({ path: './backend/.env' });

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

async function run() {
  const { data: users, error } = await supabase.from('users').select('*');
  console.log('Users in DB:', users);
  if (error) console.error('Error:', error);
}
run();

// Updated by Harshika
