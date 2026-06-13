"use client";
import Link from 'next/link'
import { Building, Briefcase, Mail, MapPin, Phone, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { useEffect, useState } from 'react'
import { api } from '@/lib/api'

interface ProfileData {
    fullName: string
    email: string
    role: string
    phone: string
}

export default function ProfilePage() {
    const [profileData, setProfileData] = useState<ProfileData | null>(null)

    useEffect(() => {
        getData()
    }, [])

    async function getData() {
        try {
            const response = await api.get('/auth/profile')
            setProfileData(response.data.user)
        } catch (error) {
            console.error('Erro ao obter dados do perfil:', error)
        }
    }

    async function handleLogout() {
        localStorage.removeItem('UNICERTtoken')
        window.location.href = '/login'
    }
    
    return (
        <div className="min-h-screen bg-background">
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-400">
                Perfil do usuário
                </p>
                <h1 className="mt-3 text-3xl font-semibold text-foreground">Meu perfil</h1>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Controle seus dados de acesso e as informações da sua instituição.
                </p>
            </div>

            <div className="flex items-center gap-3">
                <Button variant="secondary" size="sm" asChild>
                <Link href="/dashboard">Voltar ao painel</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                <Link href="/" onClick={handleLogout}>
                    Sair
                </Link>
                </Button>
            </div>
            </div>

            <div className="mt-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <Card>
                <CardHeader>
                <div>
                    <p className="text-sm font-medium text-foreground">Dados da conta</p>
                    <CardDescription>
                    Informações básicas de login e contato institucional.
                    </CardDescription>
                </div>
                </CardHeader>
                <CardContent className="space-y-4 px-6 py-0">
                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-3xl bg-slate-950/70 p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Nome</p>
                    <p className="mt-2 text-base font-semibold text-white">{profileData?.fullName || 'Nome não disponível'}</p>
                    </div>
                    <div className="rounded-3xl bg-slate-950/70 p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-400">E-mail</p>
                    <p className="mt-2 text-base font-semibold text-white">{profileData?.email || 'E-mail não disponível'}</p>
                    </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-3xl bg-slate-950/70 p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Função</p>
                    <p className="mt-2 text-base font-semibold text-white">{profileData?.role || 'Função não disponível'}</p>
                    </div>
                    <div className="rounded-3xl bg-slate-950/70 p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Telefone</p>
                    <p className="mt-2 text-base font-semibold text-white">{profileData?.phone || 'Telefone não disponível'}</p>
                    </div>
                </div>

                {/* <div className="rounded-3xl bg-slate-950/70 p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Biografia</p>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                    Gestora de credenciais acadêmicas com foco em emissão segura de diplomas e verificação em blockchain.
                    </p>
                </div> */}
                </CardContent>
            </Card>

{/*             <Card>
                <CardHeader>
                <div>
                    <p className="text-sm font-medium text-foreground">Instituição</p>
                    <CardDescription>Dados da universidade associada ao perfil.</CardDescription>
                </div>
                </CardHeader>
                <CardContent className="space-y-5 px-6 py-0">
                <div className="flex items-center gap-4 rounded-3xl bg-slate-950/70 p-5">
                    <Building className="h-5 w-5 text-sky-400" />
                    <div>
                    <p className="text-sm text-slate-400">Nome</p>
                    <p className="text-base font-semibold text-white">Universidade Nova Era</p>
                    </div>
                </div>

                <div className="flex items-center gap-4 rounded-3xl bg-slate-950/70 p-5">
                    <Mail className="h-5 w-5 text-sky-400" />
                    <div>
                    <p className="text-sm text-slate-400">E-mail de contato</p>
                    <p className="text-base font-semibold text-white">contato@unichain.edu.br</p>
                    </div>
                </div>

                <div className="flex items-center gap-4 rounded-3xl bg-slate-950/70 p-5">
                    <MapPin className="h-5 w-5 text-sky-400" />
                    <div>
                    <p className="text-sm text-slate-400">Localização</p>
                    <p className="text-base font-semibold text-white">São Paulo, SP</p>
                    </div>
                </div>

                <div className="flex items-center gap-4 rounded-3xl bg-slate-950/70 p-5">
                    <Briefcase className="h-5 w-5 text-sky-400" />
                    <div>
                    <p className="text-sm text-slate-400">Categoria</p>
                    <p className="text-base font-semibold text-white">Emissão e verificação de diplomas</p>
                    </div>
                </div>
                </CardContent>
                <CardFooter>
                <Button variant="default" size="default" asChild>
                    <Link href="/dashboard">Editar informações</Link>
                </Button>
                </CardFooter>
            </Card> */}
            </div>
        </main>
        </div>
    )
}
