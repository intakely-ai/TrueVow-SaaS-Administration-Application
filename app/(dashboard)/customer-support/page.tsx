'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function CustomerSupportPage() {
  const router = useRouter()

  useEffect(() => {
    // Redirect to inbox by default
    router.replace('/customer-support/inbox')
  }, [router])

  return null
}
