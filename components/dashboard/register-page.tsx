'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'

export default function RegisterPage() {
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [institution, setInstitution] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!fullName.trim() || !email.trim() || !institution.trim() || !password || !confirmPassword) {
      setError('Preencha todos os campos para continuar.')
      setSuccess('')
      return
    }

    if (password !== confirmPassword) {
      setError('As senhas precisam ser iguais.')
      setSuccess('')
      return
    }

    setError('')
    setSuccess('')
    setLoading(true)

    try {
      const response = await api.post('/auth/register', {
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        institution: institution.trim(),
        password,
      })

      if (response.status === 201 || response.status === 200) {
        setSuccess('Cadastro realizado com sucesso! Redirecionando para login...')
        setTimeout(() => {
          router.push('/login')
        }, 1100)
      } else {
        setError('Erro ao registrar. Tente novamente mais tarde.')
      }
    } catch (err) {
      const message = (err as any)?.response?.data?.error || 'Erro ao conectar com a API de cadastro.'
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
                Crie sua conta institucional
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-300 sm:text-base">
                Cadastre sua instituição para emitir e verificar diplomas universitários na blockchain com segurança.
              </p>
            </div>

            <div className="rounded-3xl bg-slate-950/70 p-6 ring-1 ring-white/10">
              <p className="font-medium text-slate-100">Sua jornada começa aqui</p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Proteja os registros acadêmicos da sua universidade com auditoria e integridade de dados em tempo real.
              </p>
            </div>
          </div>

          <div className="px-8 py-10 sm:px-10 lg:px-12 lg:py-12">
            <div className="mb-8">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">
                Registro institucional
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-white">Comece agora</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Informe seus dados de acesso e conecte sua instituição ao UniChain.
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <label className="block text-sm font-medium text-slate-200">
                Nome completo
                <Input
                  className="mt-2"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Nome completo"
                />
              </label>

              <label className="block text-sm font-medium text-slate-200">
                E-mail institucional
                <Input
                  className="mt-2"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="seu@universidade.edu.br"
                />
              </label>

              <label className="block text-sm font-medium text-slate-200">
                Instituição
                <Input
                  className="mt-2"
                  value={institution}
                  onChange={(event) => setInstitution(event.target.value)}
                  placeholder="Nome da instituição"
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

              <label className="block text-sm font-medium text-slate-200">
                Confirmar senha
                <Input
                  className="mt-2"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="••••••••"
                />
              </label>

              {error ? (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                  {error}
                </div>
              ) : null}

              {success ? (
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100">
                  {success}
                </div>
              ) : null}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Registrando...' : 'Criar conta'}
              </Button>
            </form>

            <div className="mt-6 flex items-center justify-between text-sm text-slate-400">
              <p>Já possui conta?</p>
              <button
                type="button"
                className="font-medium text-sky-400 hover:text-sky-300"
                onClick={() => router.push('/login')}
              >
                Ir para login
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
