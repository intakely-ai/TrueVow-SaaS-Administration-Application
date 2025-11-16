/**
 * Check Admin User Setup
 * 
 * This script verifies:
 * 1. User exists in Supabase Auth
 * 2. Admin record exists in system_admin_users
 * 3. Everything is configured correctly
 */

require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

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

async function checkAdminSetup() {
  console.log('\n╔════════════════════════════════════════════════════════════╗')
  console.log('║   Admin Setup Diagnostic                                ║')
  console.log('╚════════════════════════════════════════════════════════════╝\n')

  try {
    // Step 1: Check Auth Users
    console.log('🔍 Step 1: Checking Supabase Auth Users...')
    const { data: authData, error: authError } = await supabase.auth.admin.listUsers()
    
    if (authError) {
      console.error('❌ Error accessing Auth:', authError.message)
      return
    }

    if (!authData.users || authData.users.length === 0) {
      console.error('❌ No users found in Supabase Auth!')
      console.error('\n💡 Create a user first:')
      console.error('   Supabase Dashboard → Authentication → Users → Add User')
      return
    }

    console.log(`✅ Found ${authData.users.length} user(s) in Auth:\n`)
    authData.users.forEach((user, index) => {
      console.log(`   ${index + 1}. ${user.email}`)
      console.log(`      ID: ${user.id}`)
      console.log(`      Created: ${user.created_at}`)
      console.log(`      Confirmed: ${user.email_confirmed_at ? 'Yes' : 'No'}`)
      console.log('')
    })

    // Step 2: Check Admin Records
    console.log('🔍 Step 2: Checking system_admin_users table...')
    const { data: adminData, error: adminError } = await supabase
      .from('system_admin_users')
      .select('*')
      .order('created_at', { ascending: false })

    if (adminError) {
      console.error('❌ Error accessing system_admin_users:', adminError.message)
      if (adminError.message.includes('does not exist')) {
        console.error('\n💡 The system_admin_users table does not exist!')
        console.error('   Run the database migrations first.')
      }
      return
    }

    if (!adminData || adminData.length === 0) {
      console.error('❌ No admin records found in system_admin_users!')
      console.error('\n💡 Create an admin record:')
      console.error('   1. Run: node scripts/link-auth-user-to-admin.js')
      console.error('   2. Or use: scripts/create-admin-record.sql')
      console.error('   3. Or manually: Supabase Dashboard → Table Editor')
      return
    }

    console.log(`✅ Found ${adminData.length} admin record(s):\n`)
    adminData.forEach((admin, index) => {
      console.log(`   ${index + 1}. ${admin.email}`)
      console.log(`      Name: ${admin.first_name} ${admin.last_name}`)
      console.log(`      Role: ${admin.role}`)
      console.log(`      Active: ${admin.is_active ? '✅ Yes' : '❌ No'}`)
      console.log(`      Created: ${admin.created_at}`)
      console.log('')
    })

    // Step 3: Match Auth Users with Admin Records
    console.log('🔍 Step 3: Matching Auth users with Admin records...\n')
    
    let allMatched = true
    authData.users.forEach(user => {
      const adminRecord = adminData.find(a => 
        a.email.toLowerCase() === user.email?.toLowerCase()
      )

      if (adminRecord) {
        console.log(`✅ ${user.email}`)
        console.log(`   Auth: ✅ Exists`)
        console.log(`   Admin Record: ✅ Exists`)
        console.log(`   Active: ${adminRecord.is_active ? '✅' : '❌ NOT ACTIVE'}`)
        if (!adminRecord.is_active) {
          console.log(`   ⚠️  WARNING: Admin record is not active!`)
          allMatched = false
        }
      } else {
        console.log(`❌ ${user.email}`)
        console.log(`   Auth: ✅ Exists`)
        console.log(`   Admin Record: ❌ MISSING`)
        console.log(`   💡 Create admin record for this email`)
        allMatched = false
      }
      console.log('')
    })

    // Step 4: Check Environment
    console.log('🔍 Step 4: Checking environment configuration...\n')
    console.log(`   ADMIN_SUPABASE_URL: ${process.env.ADMIN_SUPABASE_URL ? '✅ Set' : '❌ Missing'}`)
    console.log(`   ADMIN_SUPABASE_ANON_KEY: ${process.env.ADMIN_SUPABASE_ANON_KEY ? '✅ Set' : '❌ Missing'}`)
    console.log(`   ADMIN_SUPABASE_SERVICE_KEY: ${process.env.ADMIN_SUPABASE_SERVICE_KEY ? '✅ Set' : '❌ Missing'}`)
    console.log('')

    // Summary
    console.log('╔════════════════════════════════════════════════════════════╗')
    if (allMatched && adminData.some(a => a.is_active)) {
      console.log('║   ✅ Setup Looks Good!                                    ║')
      console.log('╚════════════════════════════════════════════════════════════╝\n')
      console.log('📋 Next Steps:')
      console.log('   1. Go to: http://localhost:3000/login')
      console.log('   2. Use the email and password from Supabase Auth')
      console.log('   3. If still having issues, check browser console for errors\n')
    } else {
      console.log('║   ⚠️  Issues Found - See Above                            ║')
      console.log('╚════════════════════════════════════════════════════════════╝\n')
      console.log('💡 Common Issues:')
      if (!allMatched) {
        console.log('   - Admin record missing for one or more Auth users')
        console.log('   - Run: node scripts/link-auth-user-to-admin.js')
      }
      if (adminData.some(a => !a.is_active)) {
        console.log('   - Some admin records are not active')
        console.log('   - Set is_active = true in system_admin_users table')
      }
      console.log('')
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message)
    console.error(error)
  }
}

// Run the diagnostic
checkAdminSetup()

