'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { isTokenValid } from '@/lib/auth'

export default function HomePage() {
  const router = useRouter()

  useEffect(() => {
    const token = localStorage.getItem('UNICERTtoken')
    router.replace(token && isTokenValid(token) ? '/dashboard' : '/login')
  }, [router])

  return null
}
