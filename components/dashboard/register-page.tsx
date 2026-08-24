'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'

type UserRole = 'instituicao' | 'aluno'

export default function RegisterPage() {
  const router = useRouter()
  const [role, setRole] = useState<UserRole>('instituicao')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [institutionName, setInstitutionName] = useState('')
  const [ra, setRa] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setError('Preencha nome, e-mail e senha para continuar.')
      setSuccess('')
      return
    }

    if (role === 'instituicao' && !institutionName.trim()) {
      setError('Informe o nome da instituição.')
      setSuccess('')
      return
    }

    if (role === 'aluno' && !ra.trim()) {
      setError('Informe o RA ou matrícula do aluno.')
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
        role,
        institutionName: institutionName.trim(),
        ra: ra.trim(),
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
                {role === 'instituicao' ? 'Crie sua conta institucional' : 'Crie sua conta de aluno'}
              </h1>
              <p className="mt-4 max-w-md text-sm leading-6 text-slate-300 sm:text-base">
                {role === 'instituicao'
                  ? 'Cadastre sua instituição para emitir e verificar diplomas universitários na blockchain com segurança.'
                  : 'Cadastre-se como aluno para consultar e acompanhar seus diplomas e registros acadêmicos.'}
              </p>
            </div>

            <div className="rounded-3xl bg-slate-950/70 p-6 ring-1 ring-white/10">
              <p className="font-medium text-slate-100">Sua jornada começa aqui</p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                {role === 'instituicao'
                  ? 'Proteja os registros acadêmicos da sua universidade com auditoria e integridade de dados em tempo real.'
                  : 'Acesse seu histórico acadêmico e acompanhe seus dados de emissão e validação de diplomas.'}
              </p>
            </div>
          </div>

          <div className="px-8 py-10 sm:px-10 lg:px-12 lg:py-12">
            <div className="mb-8">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">
                {role === 'instituicao' ? 'Registro institucional' : 'Registro do aluno'}
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-white">Comece agora</h2>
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
                Nome completo
                <Input
                  className="mt-2"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder={role === 'instituicao' ? 'Nome do responsável' : 'Nome completo do aluno'}
                />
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

              {role === 'instituicao' ? (
                <label className="block text-sm font-medium text-slate-200">
                  Instituição
                  <Input
                    className="mt-2"
                    value={institutionName}
                    onChange={(event) => setInstitutionName(event.target.value)}
                    placeholder="Nome da instituição"
                  />
                </label>
              ) : (
                <label className="block text-sm font-medium text-slate-200">
                  RA / matrícula
                  <Input
                    className="mt-2"
                    value={ra}
                    onChange={(event) => setRa(event.target.value)}
                    placeholder="Digite seu RA"
                  />
                </label>
              )}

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
