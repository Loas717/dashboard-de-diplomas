"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Header } from '@/components/dashboard/header'
import { SearchSection } from '@/components/dashboard/search-section'
import { UploadSection } from '@/components/dashboard/upload-section'
import { BatchIssueSection } from '@/components/dashboard/batch-issue-section'
import { ContractDeploySection } from '@/components/dashboard/contract-deploy-section'
import { RecentActivity } from '@/components/dashboard/recent-activity'
import { InstitutionRegistryTest } from '@/components/dashboard/institution-registry-test'
import { getUserRole, isTokenValid } from '@/lib/auth'

export default function DashboardPage() {
  const router = useRouter()
  const [authorized, setAuthorized] = useState(false)
  const [isInstitution, setIsInstitution] = useState(false)
  const [institutionConfigVersion, setInstitutionConfigVersion] = useState(0)

  useEffect(() => {
    const token = localStorage.getItem('UNICERTtoken')
    if (!token || !isTokenValid(token)) {
      localStorage.removeItem('UNICERTtoken')
      router.replace('/login')
      return
    }

  setIsInstitution(getUserRole(token) === 'instituicao')
  setAuthorized(true)
  }, [router])

  if (!authorized) {
    return null
  }
//lg:grid-cols-2
  return (
    <div className="min-h-screen bg-background">
      <Header />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground">Dashboard</h2>
          <p className="mt-1 text-muted-foreground">
            Gerencie a emissão e verificação de diplomas universitários
          </p>
        </div>

        <div className="space-y-6">
          {isInstitution && (
            <div className="grid gap-6 "> 
              <SearchSection />
              {/* <div id="emissao">
                <UploadSection />
              </div> */}
            </div>
          )}

          {isInstitution && (
            <>
              <div id="contrato-institucional">
                <ContractDeploySection
                  onConfigChanged={() => setInstitutionConfigVersion((version) => version + 1)}
                />
              </div>

              <div id="emissao-lote">
                <BatchIssueSection configVersion={institutionConfigVersion} />
              </div>
            </>
          )}

          {/* <RecentActivity /> */}
        </div>
      </main>

      <footer className="border-t border-border bg-card py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-sm text-muted-foreground">
              © 2026 UniChain. Todos os direitos reservados.
            </p>
            <div className="flex items-center gap-4">
              {isInstitution && <InstitutionRegistryTest />}
              <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Termos de Uso
              </a>
              <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Privacidade
              </a>
              <a href="#" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                Suporte
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
