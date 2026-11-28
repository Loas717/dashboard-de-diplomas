'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { isTokenValid } from '@/lib/auth'

type UserRole = 'instituicao' | 'aluno'

export default function LoginPage() {
  const router = useRouter()
  const [role, setRole] = useState<UserRole>('instituicao')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('UNICERTtoken')
    if (token && isTokenValid(token)) {
      router.replace('/dashboard')
    } else if (token) {
      localStorage.removeItem('UNICERTtoken')
    }
  }, [router])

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
        role,
      })

      if (response.status === 200) {
        console.log('Login bem-sucedido:', response.data)
        localStorage.setItem('UNICERTtoken', response.data.token)
        router.push('/dashboard')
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
                {role === 'instituicao' ? 'Acesse seu painel institucional' : 'Acesse seu painel do aluno'}
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-300 sm:text-base">
                {role === 'instituicao'
                  ? 'Entre com suas credenciais da instituição para gerenciar a emissão e a verificação de diplomas em blockchain.'
                  : 'Entre com suas credenciais para consultar seus diplomas e acompanhar seus registros acadêmicos.'}
              </p>
            </div>

            {/* <div className="rounded-3xl bg-slate-950/70 p-6 ring-1 ring-white/10">
              <p className="font-medium text-slate-100">Segurança ativa</p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Todos os acessos são auditados e protegidos por camadas de segurança na nuvem.
              </p>
            </div> */}
          </div>

          <div className="px-8 py-10 sm:px-10 lg:px-12 lg:py-12">
            <div className="mb-8">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">
                Login do usuário
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-white">Bem-vindo de volta</h2>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <label className="block text-sm font-medium text-slate-200">
                Tipo de usuário
                <select
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-white outline-none ring-0"
                  value={role}
                  onChange={(event) => setRole(event.target.value as UserRole)}
                >
                  <option value="instituicao">Instituição</option>
                  <option value="aluno">Aluno</option>
                </select>
              </label>

              <label className="block text-sm font-medium text-slate-200">
                E-mail
                <Input
                  className="mt-2"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={role === 'instituicao' ? 'seu@universidade.edu.br' : 'seu@email.com'}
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
                {/* <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-sky-400 focus:ring-sky-400"
                  />
                  Lembrar meu acesso
                </label> */}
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
