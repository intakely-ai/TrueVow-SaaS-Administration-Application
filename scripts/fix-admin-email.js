/**
 * Fix Admin Email Mismatch
 * 
 * This script fixes the email mismatch between Auth and Admin records
 */

require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

if (!process.env.ADMIN_SUPABASE_URL || !process.env.ADMIN_SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing environment variables')
  process.exit(1)
}

const supabase = createClient(
  process.env.ADMIN_SUPABASE_URL,
  process.env.ADMIN_SUPABASE_SERVICE_KEY
)

async function fixAdminEmail() {
  console.log('\n╔════════════════════════════════════════════════════════════╗')
  console.log('║   Fixing Admin Email Mismatch                             ║')
  console.log('╚════════════════════════════════════════════════════════════╝\n')

  const correctEmail = 'yasha.afghan@gmail.com'
  const wrongEmail = 'yasha.afghan@gmail.com.com'

  try {
    // Check if wrong email exists
    const { data: wrongRecord, error: checkError } = await supabase
      .from('system_admin_users')
      .select('*')
      .eq('email', wrongEmail)
      .single()

    if (checkError && checkError.code !== 'PGRST116') {
      console.error('❌ Error checking records:', checkError.message)
      return
    }

    if (wrongRecord) {
      console.log('🔍 Found record with wrong email:', wrongEmail)
      console.log('   Updating to correct email:', correctEmail)
      
      // Update the email
      const { data: updated, error: updateError } = await supabase
        .from('system_admin_users')
        .update({ email: correctEmail })
        .eq('email', wrongEmail)
        .select()
        .single()

      if (updateError) {
        console.error('❌ Error updating email:', updateError.message)
        return
      }

      console.log('✅ Email updated successfully!')
      console.log('   New email:', updated.email)
    } else {
      // Check if correct email already exists
      const { data: existing, error: existingError } = await supabase
        .from('system_admin_users')
        .select('*')
        .eq('email', correctEmail)
        .single()

      if (existing) {
        console.log('✅ Admin record already exists with correct email!')
        console.log('   Email:', existing.email)
        console.log('   Name:', existing.first_name, existing.last_name)
        console.log('   Role:', existing.role)
        console.log('   Active:', existing.is_active)
      } else {
        console.log('🔍 No record found with correct email')
        console.log('   Creating new admin record...')
        
        // Create new record
        const { data: newRecord, error: createError } = await supabase
          .from('system_admin_users')
          .insert({
            email: correctEmail,
            first_name: 'Yasha',
            last_name: 'Afghan',
            role: 'super_admin',
            is_active: true,
            auth_provider: 'email',
            mfa_enabled: false
          })
          .select()
          .single()

        if (createError) {
          console.error('❌ Error creating record:', createError.message)
          return
        }

        console.log('✅ Admin record created!')
        console.log('   Email:', newRecord.email)
        console.log('   Name:', newRecord.first_name, newRecord.last_name)
        console.log('   Role:', newRecord.role)
      }
    }

    // Verify
    console.log('\n🔍 Verifying setup...\n')
    const { data: finalRecord, error: verifyError } = await supabase
      .from('system_admin_users')
      .select('*')
      .eq('email', correctEmail)
      .single()

    if (verifyError) {
      console.error('❌ Verification failed:', verifyError.message)
      return
    }

    console.log('╔════════════════════════════════════════════════════════════╗')
    console.log('║   ✅ Setup Complete!                                       ║')
    console.log('╚════════════════════════════════════════════════════════════╝\n')
    console.log('📋 Admin Record:')
    console.log(`   Email:    ${finalRecord.email}`)
    console.log(`   Name:     ${finalRecord.first_name} ${finalRecord.last_name}`)
    console.log(`   Role:     ${finalRecord.role}`)
    console.log(`   Active:   ${finalRecord.is_active ? '✅ Yes' : '❌ No'}`)
    console.log('\n🚀 You can now sign in at: http://localhost:3000/login')
    console.log(`   Email:    ${correctEmail}`)
    console.log('   Password: [The password you set in Supabase Auth]\n')

  } catch (error) {
    console.error('❌ Unexpected error:', error.message)
    console.error(error)
  }
}

fixAdminEmail()

