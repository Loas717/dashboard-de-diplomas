'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'

export default function VerifyEmailPage() {
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('Confirmando seu e-mail...')

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('token')
    if (!token) {
      setStatus('error')
      setMessage('Link de confirmação inválido.')
      return
    }

    api.post('/auth/verify-email', { token })
      .then((response) => {
        setStatus('success')
        setMessage(response.data.message)
      })
      .catch((error) => {
        setStatus('error')
        setMessage(error?.response?.data?.error || 'Não foi possível confirmar o e-mail.')
      })
  }, [])

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-50">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900 p-8 text-center">
        <h1 className="text-2xl font-semibold">
          {status === 'success' ? 'E-mail confirmado' : status === 'error' ? 'Confirmação necessária' : 'Verificando'}
        </h1>
        <p className="mt-4 text-sm leading-6 text-slate-300">{message}</p>
        {status !== 'loading' ? (
          <Button className="mt-6 w-full" onClick={() => router.push('/login')}>
            Ir para login
          </Button>
        ) : null}
      </div>
    </div>
  )
}
