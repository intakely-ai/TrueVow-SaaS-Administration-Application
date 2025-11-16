/**
 * Add NEXT_PUBLIC_ environment variables to .env.local
 * 
 * This script duplicates ADMIN_* variables as NEXT_PUBLIC_* for client-side access
 */

require('dotenv').config({ path: '.env.local' })
const fs = require('fs')
const path = require('path')

const envPath = path.join(process.cwd(), '.env.local')

function addNextPublicVars() {
  console.log('\n╔════════════════════════════════════════════════════════════╗')
  console.log('║   Adding NEXT_PUBLIC_ Environment Variables            ║')
  console.log('╚════════════════════════════════════════════════════════════╝\n')

  if (!fs.existsSync(envPath)) {
    console.error('❌ .env.local file not found!')
    process.exit(1)
  }

  // Read existing .env.local
  let envContent = fs.readFileSync(envPath, 'utf8')
  
  // Check if NEXT_PUBLIC_ vars already exist
  if (envContent.includes('NEXT_PUBLIC_ADMIN_SUPABASE_URL')) {
    console.log('✅ NEXT_PUBLIC_ADMIN_SUPABASE_URL already exists')
  } else {
    // Get the values from existing vars
    const urlMatch = envContent.match(/^ADMIN_SUPABASE_URL=(.+)$/m)
    const keyMatch = envContent.match(/^ADMIN_SUPABASE_ANON_KEY=(.+)$/m)
    
    if (urlMatch && keyMatch) {
      const url = urlMatch[1].trim()
      const key = keyMatch[1].trim()
      
      // Add NEXT_PUBLIC_ versions
      envContent += '\n# =====================================================\n'
      envContent += '# CLIENT-SIDE: NEXT_PUBLIC_ Variables (Required for client components)\n'
      envContent += '# =====================================================\n'
      envContent += `NEXT_PUBLIC_ADMIN_SUPABASE_URL=${url}\n`
      envContent += `NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY=${key}\n`
      
      fs.writeFileSync(envPath, envContent, 'utf8')
      console.log('✅ Added NEXT_PUBLIC_ADMIN_SUPABASE_URL')
      console.log('✅ Added NEXT_PUBLIC_ADMIN_SUPABASE_ANON_KEY')
      console.log('\n📝 Updated .env.local file')
    } else {
      console.error('❌ Could not find ADMIN_SUPABASE_URL or ADMIN_SUPABASE_ANON_KEY in .env.local')
      console.error('   Make sure these variables are set first!')
      process.exit(1)
    }
  }

  console.log('\n✅ Done! Restart your dev server for changes to take effect.')
  console.log('   Run: npm run dev\n')
}

addNextPublicVars()

