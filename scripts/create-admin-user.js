/**
 * Create First Admin User for SaaS Admin Dashboard
 * 
 * This script creates a user in Supabase Auth and links it to system_admin_users table
 * 
 * Usage:
 *   node scripts/create-admin-user.js
 * 
 * You'll be prompted for:
 *   - Email address
 *   - Password (will be hashed by Supabase)
 *   - First name
 *   - Last name
 *   - Role (super_admin, admin, support, finance, readonly)
 */

require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')
const readline = require('readline')

// Validate environment
if (!process.env.ADMIN_SUPABASE_URL) {
  console.error('❌ Missing ADMIN_SUPABASE_URL in .env.local')
  process.exit(1)
}

if (!process.env.ADMIN_SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing ADMIN_SUPABASE_SERVICE_KEY in .env.local')
  console.error('   This is required to create users. Get it from:')
  console.error('   Supabase Dashboard → Settings → API → Service Role Key')
  process.exit(1)
}

const supabase = createClient(
  process.env.ADMIN_SUPABASE_URL,
  process.env.ADMIN_SUPABASE_SERVICE_KEY
)

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
})

function question(query) {
  return new Promise(resolve => rl.question(query, resolve))
}

async function createAdminUser() {
  console.log('\n╔════════════════════════════════════════════════════════════╗')
  console.log('║   Create First Admin User                                  ║')
  console.log('╚════════════════════════════════════════════════════════════╝\n')

  try {
    // Get user input
    const email = await question('📧 Email address: ')
    if (!email || !email.includes('@')) {
      console.error('❌ Invalid email address')
      rl.close()
      process.exit(1)
    }

    const password = await question('🔒 Password (min 6 characters): ')
    if (!password || password.length < 6) {
      console.error('❌ Password must be at least 6 characters')
      rl.close()
      process.exit(1)
    }

    const firstName = await question('👤 First name: ')
    if (!firstName) {
      console.error('❌ First name is required')
      rl.close()
      process.exit(1)
    }

    const lastName = await question('👤 Last name: ')
    if (!lastName) {
      console.error('❌ Last name is required')
      rl.close()
      process.exit(1)
    }

    console.log('\n📋 Available roles:')
    console.log('   1. super_admin  - Full platform access')
    console.log('   2. admin        - Most administrative tasks')
    console.log('   3. support     - Customer support tasks')
    console.log('   4. finance      - Billing & invoicing')
    console.log('   5. readonly    - View-only access')
    
    const roleInput = await question('\n🔑 Role (1-5, default: super_admin): ')
    const roleMap = {
      '1': 'super_admin',
      '2': 'admin',
      '3': 'support',
      '4': 'finance',
      '5': 'readonly'
    }
    const role = roleMap[roleInput] || 'super_admin'

    const title = await question('💼 Title (optional, e.g., "CEO", "CTO"): ') || null

    console.log('\n⏳ Creating admin user...\n')

    // Step 1: Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        first_name: firstName,
        last_name: lastName,
        role: role,
        title: title
      }
    })

    if (authError) {
      console.error('❌ Error creating auth user:', authError.message)
      if (authError.message.includes('already registered')) {
        console.error('\n💡 This email is already registered.')
        console.error('   You can either:')
        console.error('   1. Use a different email')
        console.error('   2. Reset the password in Supabase Dashboard')
        console.error('   3. Sign in directly with this email')
      }
      rl.close()
      process.exit(1)
    }

    if (!authData.user) {
      console.error('❌ Failed to create user')
      rl.close()
      process.exit(1)
    }

    console.log('✅ Auth user created:', authData.user.email)

    // Step 2: Create record in system_admin_users table
    const { data: adminData, error: adminError } = await supabase
      .from('system_admin_users')
      .insert({
        email: email.toLowerCase(),
        first_name: firstName,
        last_name: lastName,
        title: title,
        role: role,
        is_active: true,
        auth_provider: 'email',
        mfa_enabled: false
      })
      .select()
      .single()

    if (adminError) {
      console.error('⚠️  Auth user created, but error linking to system_admin_users:', adminError.message)
      console.error('   You can still sign in, but the admin record needs to be created manually.')
      console.error('   User ID:', authData.user.id)
      rl.close()
      process.exit(1)
    }

    console.log('✅ Admin record created in database')

    // Success!
    console.log('\n╔════════════════════════════════════════════════════════════╗')
    console.log('║   ✅ Admin User Created Successfully!                        ║')
    console.log('╚════════════════════════════════════════════════════════════╝\n')
    
    console.log('📋 Login Credentials:')
    console.log(`   Email:    ${email}`)
    console.log(`   Password: ${'*'.repeat(password.length)}`)
    console.log(`   Role:     ${role}`)
    console.log(`   Name:     ${firstName} ${lastName}`)
    console.log('\n🚀 You can now sign in at: http://localhost:3000/login\n')

  } catch (error) {
    console.error('❌ Unexpected error:', error.message)
    console.error(error)
  } finally {
    rl.close()
  }
}

// Run the script
createAdminUser()

