"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import ProfilePage from '@/components/dashboard/profile-page'
import { isTokenValid } from '@/lib/auth'

export default function ProfileRoute() {
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('UNICERTtoken')
    if (!token || !isTokenValid(token)) {
      localStorage.removeItem('UNICERTtoken')
      router.replace('/login')
      return
    }

    setAuthorized(true)
  }, [router])

  if (!authorized) {
    return null
  }

  return <ProfilePage />
}
