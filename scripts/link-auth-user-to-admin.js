/**
 * Link Existing Supabase Auth User to system_admin_users Table
 * 
 * Use this if you've already created a user in Supabase Auth Dashboard
 * and need to create the corresponding admin record.
 * 
 * Usage:
 *   node scripts/link-auth-user-to-admin.js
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

async function linkAuthUserToAdmin() {
  console.log('\n╔════════════════════════════════════════════════════════════╗')
  console.log('║   Link Auth User to Admin Record                          ║')
  console.log('╚════════════════════════════════════════════════════════════╝\n')

  try {
    // Get user input
    const email = await question('📧 Email address (from Supabase Auth): ')
    if (!email || !email.includes('@')) {
      console.error('❌ Invalid email address')
      rl.close()
      process.exit(1)
    }

    // Check if user exists in Auth
    console.log('\n⏳ Checking if user exists in Supabase Auth...')
    const { data: authUsers, error: authError } = await supabase.auth.admin.listUsers()
    
    if (authError) {
      console.error('❌ Error checking auth users:', authError.message)
      rl.close()
      process.exit(1)
    }

    const authUser = authUsers.users.find(u => u.email?.toLowerCase() === email.toLowerCase())
    
    if (!authUser) {
      console.error(`❌ User with email "${email}" not found in Supabase Auth`)
      console.error('\n💡 Make sure you created the user in:')
      console.error('   Supabase Dashboard → Authentication → Users')
      rl.close()
      process.exit(1)
    }

    console.log('✅ Found user in Supabase Auth:', authUser.email)

    // Check if admin record already exists
    const { data: existingAdmin, error: checkError } = await supabase
      .from('system_admin_users')
      .select('*')
      .eq('email', email.toLowerCase())
      .single()

    if (existingAdmin && !checkError) {
      console.log('⚠️  Admin record already exists for this email!')
      console.log('\n📋 Existing record:')
      console.log(`   Admin ID: ${existingAdmin.admin_id}`)
      console.log(`   Name: ${existingAdmin.first_name} ${existingAdmin.last_name}`)
      console.log(`   Role: ${existingAdmin.role}`)
      console.log(`   Active: ${existingAdmin.is_active}`)
      
      const update = await question('\n❓ Update this record? (y/n, default: n): ')
      if (update.toLowerCase() !== 'y') {
        console.log('\n✅ Keeping existing record. You can now sign in!')
        rl.close()
        return
      }
    }

    // Get admin details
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
    console.log('   1. super_admin  - Full platform access (recommended)')
    console.log('   2. admin        - Most administrative tasks')
    console.log('   3. support     - Customer support tasks')
    console.log('   4. finance      - Billing & invoicing')
    console.log('   5. readonly     - View-only access')
    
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

    console.log('\n⏳ Creating admin record...\n')

    // Create or update admin record
    const adminData = {
      email: email.toLowerCase(),
      first_name: firstName,
      last_name: lastName,
      title: title,
      role: role,
      is_active: true,
      auth_provider: 'email',
      mfa_enabled: false
    }

    let result
    if (existingAdmin && !checkError) {
      // Update existing record
      const { data, error } = await supabase
        .from('system_admin_users')
        .update(adminData)
        .eq('email', email.toLowerCase())
        .select()
        .single()

      result = { data, error }
      console.log('🔄 Updating existing admin record...')
    } else {
      // Create new record
      const { data, error } = await supabase
        .from('system_admin_users')
        .insert(adminData)
        .select()
        .single()

      result = { data, error }
      console.log('➕ Creating new admin record...')
    }

    if (result.error) {
      console.error('❌ Error creating/updating admin record:', result.error.message)
      console.error('\n💡 Make sure the system_admin_users table exists.')
      console.error('   Run migrations if needed.')
      rl.close()
      process.exit(1)
    }

    // Success!
    console.log('\n╔════════════════════════════════════════════════════════════╗')
    console.log('║   ✅ Admin Record Created Successfully!                    ║')
    console.log('╚════════════════════════════════════════════════════════════╝\n')
    
    console.log('📋 Admin Details:')
    console.log(`   Email:    ${email}`)
    console.log(`   Name:     ${firstName} ${lastName}`)
    console.log(`   Role:     ${role}`)
    if (title) console.log(`   Title:    ${title}`)
    console.log(`   Active:   ${result.data.is_active}`)
    console.log('\n🚀 You can now sign in at: http://localhost:3000/login\n')
    console.log('📝 Login Credentials:')
    console.log(`   Email:    ${email}`)
    console.log(`   Password: [The password you set in Supabase Dashboard]`)

  } catch (error) {
    console.error('❌ Unexpected error:', error.message)
    console.error(error)
  } finally {
    rl.close()
  }
}

// Run the script
linkAuthUserToAdmin()

