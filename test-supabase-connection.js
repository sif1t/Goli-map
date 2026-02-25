// Test Supabase Connection
// Run this with: node test-supabase-connection.js

require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log('\n🔍 Checking Supabase Configuration...\n');

// Check if credentials exist
if (!supabaseUrl || !supabaseKey) {
    console.error('❌ ERROR: Supabase credentials not found in .env.local');
    console.log('\nPlease create a .env.local file with:');
    console.log('NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co');
    console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key');
    process.exit(1);
}

console.log('✅ Credentials found');
console.log(`📍 URL: ${supabaseUrl}`);
console.log(`🔑 Key: ${supabaseKey.substring(0, 20)}...`);

// Validate URL format
const urlPattern = /^https:\/\/[a-z0-9]+\.supabase\.co$/;
if (!urlPattern.test(supabaseUrl)) {
    console.log('\n⚠️  WARNING: URL format looks incorrect');
    console.log('   Expected format: https://xxxxx.supabase.co');
    console.log(`   Your URL: ${supabaseUrl}`);
    console.log('\n   Please verify your Supabase project URL');
}

// Test connection
console.log('\n🌐 Testing connection...\n');

fetch(`${supabaseUrl}/auth/v1/health`, {
    headers: {
        'apikey': supabaseKey
    }
})
    .then(res => {
        if (res.ok) {
            console.log('✅ Supabase is reachable!');
            console.log('✅ Auth service is working!\n');
        } else {
            console.error(`❌ Connection failed: ${res.status} ${res.statusText}`);
            console.log('   Your Supabase credentials might be incorrect\n');
            throw new Error(`HTTP ${res.status}`);
        }
    })
    .catch(err => {
        console.error('❌ Connection error:', err.message);
        console.log('\n📝 Troubleshooting:');
        console.log('1. Verify your Supabase project exists');
        console.log('2. Check your Supabase Dashboard → Settings → API');
        console.log('3. Copy the correct URL and anon/public key');
        console.log('4. Update your .env.local file');
        console.log('5. Restart your dev server\n');
    });
