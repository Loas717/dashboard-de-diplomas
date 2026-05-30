'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!email.trim() || !password.trim()) {
      setError('Informe e-mail e senha para continuar.')
      return
    }

    setError('')
    setLoading(true)

    try {
      const response = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      })

      if (response.status === 200) {
        router.push('/dashboard')
        localStorage.setItem('UNICERTtoken', response.data.token)
      } else {
        setError('Falha ao autenticar. Verifique suas credenciais.')
      }
    } catch (err) {
      const message = (err as any)?.response?.data?.error || 'Erro ao conectar com a API de login.'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-slate-50">
      <div className="w-full max-w-3xl overflow-hidden rounded-4xl border border-white/10 bg-slate-900/90 shadow-2xl shadow-black/40 backdrop-blur-sm">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6 bg-linear-to-br from-slate-950 via-slate-900 to-slate-800 px-8 py-10 lg:px-12 lg:py-12">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-400/80">
                UniChain
              </p>
              <h1 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                Acesse seu painel de diplomas
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-300 sm:text-base">
                Entre com suas credenciais da instituição para gerenciar a emissão e a verificação de diplomas em blockchain.
              </p>
            </div>

            <div className="rounded-3xl bg-slate-950/70 p-6 ring-1 ring-white/10">
              <p className="font-medium text-slate-100">Segurança ativa</p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Todos os acessos são auditados e protegidos por camadas de segurança na nuvem.
              </p>
            </div>
          </div>

          <div className="px-8 py-10 sm:px-10 lg:px-12 lg:py-12">
            <div className="mb-8">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">
                Login do usuário
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-white">Bem-vindo de volta</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Insira seu e-mail e senha para entrar no painel.
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <label className="block text-sm font-medium text-slate-200">
                E-mail
                <Input
                  className="mt-2"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="seu@universidade.edu.br"
                />
              </label>

              <label className="block text-sm font-medium text-slate-200">
                Senha
                <Input
                  className="mt-2"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                />
              </label>

              <div className="flex flex-col gap-4 text-sm text-slate-300 sm:flex-row sm:items-center sm:justify-between">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-sky-400 focus:ring-sky-400"
                  />
                  Lembrar meu acesso
                </label>
                <div className="flex items-center gap-4">
                  <button type="button" className="font-medium text-sky-400 hover:text-sky-300">
                    Esqueceu a senha?
                  </button>
                  <button
                    type="button"
                    className="font-medium text-slate-100 hover:text-white"
                    onClick={() => router.push('/register')}
                  >
                    Criar conta
                  </button>
                </div>
              </div>

              {error ? (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                  {error}
                </div>
              ) : null}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-400">
              Ao continuar, você concorda com os termos de uso e política de privacidade.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
