const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  'https://vjmzqpwmtthhvhpvmehe.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZqbXpxcHdtdHRoaHZocHZtZWhlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzNDQ4MzIsImV4cCI6MjA4ODkyMDgzMn0.cqZentk31TMyRqZkgGAQNczY7bacoMfI-eDpU2lrgSs'
);

async function test() {
  const { data, error } = await supabase.from('deals').select('*');
  console.log('Deals Data:', data);
  console.log('Deals Error:', error);
}

test();
