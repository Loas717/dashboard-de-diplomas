'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { isTokenValid } from '@/lib/auth'

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    const token = localStorage.getItem('UNICERTtoken')

    if (token && isTokenValid(token)) {
      router.replace('/dashboard')
      return
    }

    if (token) {
      localStorage.removeItem('UNICERTtoken')
    }

    router.replace('/login')
  }, [router])

  return null
}
