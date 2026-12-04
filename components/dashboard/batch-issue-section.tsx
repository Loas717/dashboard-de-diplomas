'use client'

import { useEffect, useState } from 'react'
import { BrowserProvider, Contract, id as keccak256, TypedDataEncoder } from 'ethers'
import { CheckCircle2, Download, FileStack, Hash, Loader2, Plus, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { switchToTestNetwork, TEST_NETWORKS, type TestChainId } from '@/lib/blockchain-networks'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

type StudentOption = {
  id: number
  fullName: string
  ra: string
}

type BatchRow = {
  id: string
  studentName: string
  courseName: string
  ra: string
  documentHash: string
  certificateJson?: Record<string, unknown>
  status: 'pending' | 'issued' | 'error'
}

type MetaMaskWindow = Window & typeof globalThis & {
  ethereum?: {
    request: (args: { method: string; params?: any[] }) => Promise<any>
  }
}

const batchSignatureTypes = {
  CertificateBatch: [
    { name: 'loteId', type: 'uint256' },
    { name: 'raizMerkle', type: 'bytes32' },
    { name: 'credentialHashes', type: 'bytes32[]' },
  ],
}

function createRow(): BatchRow {
  return {
    id: crypto.randomUUID(),
    studentName: '',
    courseName: '',
    ra: '',
    documentHash: '',
    status: 'pending',
  }
}

async function hashCertificate(row: BatchRow) {
  const payload = JSON.stringify({
    studentName: row.studentName.trim(),
    courseName: row.courseName.trim(),
    ra: row.ra.trim(),
  })
  return keccak256(payload)
}

function downloadCertificateJson(row: BatchRow) {
  if (!row.certificateJson) return

  const blob = new Blob([JSON.stringify(row.certificateJson, null, 2)], {
    type: 'application/json',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `diploma_${row.ra || 'aluno'}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function BatchIssueSection({ configVersion }: { configVersion: number }) {
  const [batchId, setBatchId] = useState('')
  const [courseName, setCourseName] = useState('')
  const [students, setStudents] = useState<StudentOption[]>([])
  const [rows, setRows] = useState<BatchRow[]>([createRow()])
  const [loadingStudents, setLoadingStudents] = useState(true)
  const [loadingInstitutionConfig, setLoadingInstitutionConfig] = useState(true)
  const [institutionConfigReady, setInstitutionConfigReady] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  useEffect(() => {
    async function loadStudents() {
      try {
        const response = await api.get('/users/get-alunos')
        const availableStudents = Array.isArray(response.data)
          ? response.data
              .filter((student: any) => student?.role === 'aluno' && student?.ra)
              .map((student: any) => ({
                id: student.id,
                fullName: student.fullName,
                ra: String(student.ra),
              }))
          : []
        setStudents(availableStudents)
      } catch {
        setFeedback({ type: 'error', message: 'Não foi possível carregar os alunos cadastrados.' })
      } finally {
        setLoadingStudents(false)
      }
    }

    loadStudents()
  }, [])

  useEffect(() => {
    let active = true

    async function loadInstitutionConfig() {
      setLoadingInstitutionConfig(true)
      try {
        const response = await api.get('/institutions/me')
        const institution = response.data?.institution
        if (active) {
          setInstitutionConfigReady(Boolean(institution?.walletAddress && institution?.contractAddress))
        }
      } catch {
        if (active) setInstitutionConfigReady(false)
      } finally {
        if (active) setLoadingInstitutionConfig(false)
      }
    }

    loadInstitutionConfig()

    return () => {
      active = false
    }
  }, [configVersion])

  function updateRow(id: string, changes: Partial<BatchRow>) {
    setRows((currentRows) =>
      currentRows.map((row) => (row.id === id ? { ...row, ...changes, status: 'pending' } : row)),
    )
  }

  function selectStudent(rowId: string, value: string) {
    const student = students.find((item) => item.ra === value)
    updateRow(rowId, {
      ra: value,
      studentName: student?.fullName ?? '',
    })
  }

  function addRow() {
    setRows((currentRows) => [...currentRows, createRow()])
  }

  function removeRow(id: string) {
    setRows((currentRows) => {
      if (currentRows.length === 1) return currentRows
      return currentRows.filter((row) => row.id !== id)
    })
  }

  async function handleSubmit() {
    setFeedback(null)

    if (!Number.isSafeInteger(Number(batchId)) || Number(batchId) < 1 || !courseName.trim()) {
      setFeedback({ type: 'error', message: 'Informe o identificador do lote e o curso.' })
      return
    }

    if (rows.some((row) => !row.ra || !row.studentName || !row.courseName)) {
      setFeedback({ type: 'error', message: 'Preencha aluno e curso em todas as linhas.' })
      return
    }

    const duplicateRAs = rows.map((row) => row.ra).filter((ra, index, all) => all.indexOf(ra) !== index)
    if (duplicateRAs.length > 0) {
      setFeedback({ type: 'error', message: 'Não repita o mesmo aluno no lote.' })
      return
    }

    const ethereum = typeof window !== 'undefined' ? (window as MetaMaskWindow).ethereum : undefined
    if (!ethereum) {
      setFeedback({ type: 'error', message: 'MetaMask não detectada. Instale a extensão e tente novamente.' })
      return
    }

    setSubmitting(true)
    let submittedTxHash: string | undefined

    try {
      const certificates = await Promise.all(
        rows.map(async (row) => ({
          studentName: row.studentName.trim(),
          courseName: row.courseName.trim(),
          ra: row.ra.trim(),
          documentHash: await hashCertificate(row),
        })),
      )

      const preparationResponse = await api.post('/certificados/registrar-lote/preparar', {
        loteId: Number(batchId),
        certificados: certificates,
      })
      const preparation = preparationResponse.data?.data
      if (
        !preparation?.domain ||
        !preparation?.types ||
        !preparation?.contractAddress ||
        !preparation?.walletAddress ||
        !Array.isArray(preparation.certificados) ||
        preparation.certificados.length !== certificates.length
      ) {
        throw new Error('O servidor retornou dados incompletos para preparar a assinatura.')
      }

      await ethereum.request({ method: 'eth_requestAccounts' })
      const chainId = String(preparation.domain.chainId)
      if (!Object.hasOwn(TEST_NETWORKS, chainId)) {
        throw new Error(`A rede configurada para este contrato não é suportada (chain ID ${chainId}).`)
      }
      await switchToTestNetwork(ethereum, chainId as TestChainId)
      const provider = new BrowserProvider(ethereum)
      const signer = await provider.getSigner()
      const signerAddress = await signer.getAddress()
      if (signerAddress.toLowerCase() !== preparation.walletAddress.toLowerCase()) {
        throw new Error('Conecte a carteira institucional cadastrada para assinar e registrar este lote.')
      }

      const network = await provider.getNetwork()
      if (network.chainId !== BigInt(preparation.domain.chainId)) {
        throw new Error(`Selecione na MetaMask a rede configurada para este contrato (chain ID ${preparation.domain.chainId}).`)
      }

      const credentialHashes = preparation.certificados.map((item: any) => {
        const credential = item.credential
        const message = {
          issuer: credential.issuer,
          issuanceDate: credential.issuanceDate,
          credentialSubject: {
            id: credential.credentialSubject.id,
            name: credential.credentialSubject.name,
            degree: credential.credentialSubject.degree,
            fileHash: credential.credentialSubject.fileHash,
            keys: credential.credentialSubject.keys,
          },
          documentHash: credential.documentHash,
        }
        return TypedDataEncoder.hash(preparation.domain, preparation.types, message)
      })
      const batchProof = {
        loteId: preparation.loteId,
        raizMerkle: preparation.raizMerkle,
        credentialHashes,
      }
      const batchSignature = await signer.signTypedData(
        preparation.domain,
        batchSignatureTypes,
        batchProof,
      )
      const signedCertificates = preparation.certificados.map((item: any) => ({
        ...item,
        credential: {
          ...item.credential,
          proof: {
            ...item.credential.proof,
            type: 'EthereumEip712BatchSignature2021',
            proofValue: batchSignature,
            eip712Domain: preparation.domain,
            batch: batchProof,
          },
        },
      }))

      const contract = new Contract(
        preparation.contractAddress,
        ['function registrarLote(uint256 loteId, bytes32 raizMerkle)'],
        signer,
      )
      const transaction = await contract.registrarLote(BigInt(preparation.loteId), preparation.raizMerkle)
      submittedTxHash = transaction.hash
      await transaction.wait()

      const response = await api.post('/certificados/registrar-lote', {
        loteId: preparation.loteId,
        raizMerkle: preparation.raizMerkle,
        txHash: transaction.hash,
        certificados: signedCertificates,
      })
      const savedCertificates = response.data?.data?.certificados ?? []
      if (savedCertificates.length !== certificates.length) {
        throw new Error('O servidor não confirmou todos os certificados do lote.')
      }
      setRows((currentRows) =>
        currentRows.map((row, index) => ({
          ...row,
          documentHash: savedCertificates[index]?.documentHash ?? certificates[index].documentHash,
          certificateJson: savedCertificates[index]
            ? {
                credential: savedCertificates[index].credential,
                blockchain: savedCertificates[index].blockchain,
              }
            : undefined,
          status: 'issued',
        })),
      )
      setFeedback({ type: 'success', message: 'Lote registrado com sucesso na blockchain.' })
    } catch (error) {
      const message =
        (error as any)?.response?.data?.details ||
        (error as any)?.message ||
        'Não foi possível registrar o lote.'
      setRows((currentRows) => currentRows.map((row) => ({ ...row, status: 'error' })))
      setFeedback({
        type: 'error',
        message: submittedTxHash
          ? `${message} A transação foi enviada (${submittedTxHash}); contate o suporte antes de tentar novamente.`
          : message,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-foreground">
            <FileStack className="h-5 w-5 text-primary" />
            Emissão em lote
          </CardTitle>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          {rows.length} {rows.length === 1 ? 'certificado' : 'certificados'}
        </span>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,0.5fr)_minmax(0,1fr)]">
          <label className="space-y-2 text-sm font-medium text-foreground">
            Identificador do lote
            <Input
              type="number"
              min="1"
              value={batchId}
              onChange={(event) => setBatchId(event.target.value)}
              placeholder="Ex.: 20260901"
            />
          </label>
          <label className="space-y-2 text-sm font-medium text-foreground">
            Curso
            <Input
              value={courseName}
              onChange={(event) => {
                const value = event.target.value
                setCourseName(value)
                setRows((currentRows) => currentRows.map((row) => ({ ...row, courseName: value, status: 'pending' })))
              }}
              placeholder="Ex.: Ciência da Computação"
            />
          </label>
        </div>

        <div className="rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-56">Aluno</TableHead>
                <TableHead className="min-w-48">Curso</TableHead>
                <TableHead className="min-w-32">RA</TableHead>
                <TableHead>Hash</TableHead>
                <TableHead className="text-right">Ação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell>
                    <select
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary"
                      value={row.ra}
                      onChange={(event) => selectStudent(row.id, event.target.value)}
                      disabled={loadingStudents || submitting}
                    >
                      <option value="">{loadingStudents ? 'Carregando...' : 'Selecione um aluno'}</option>
                      {students.map((student) => (
                        <option key={student.id} value={student.ra}>
                          {student.fullName} · {student.ra}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                  <TableCell>
                    <Input
                      value={row.courseName}
                      onChange={(event) => updateRow(row.id, { courseName: event.target.value })}
                      placeholder="Curso"
                      disabled={submitting}
                    />
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-muted-foreground">{row.ra || '—'}</span>
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" title={row.documentHash || 'Gerado ao emitir'}>
                      <Hash className="h-3.5 w-3.5" />
                      {row.documentHash ? `${row.documentHash.slice(0, 10)}...` : 'Gerado ao emitir'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      {row.status === 'issued' ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : null}
                      {row.status === 'issued' ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => downloadCertificateJson(row)}
                          aria-label="Baixar certificado em JSON"
                          title="Baixar certificado em JSON"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeRow(row.id)}
                        disabled={rows.length === 1 || submitting}
                        aria-label="Remover certificado do lote"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <Button type="button" variant="outline" onClick={addRow} disabled={submitting}>
            <Plus className="h-4 w-4" />
            Adicionar aluno
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || loadingStudents || loadingInstitutionConfig || !institutionConfigReady}
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileStack className="h-4 w-4" />}
            {submitting ? 'Assinando e registrando lote...' : 'Emitir lote'}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          A carteira solicitará uma assinatura para todos os certificados do lote e uma confirmação da transação.
        </p>

        {feedback ? (
          <div
            className={`rounded-md border px-4 py-3 text-sm ${
              feedback.type === 'success'
                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-destructive/20 bg-destructive/10 text-destructive'
            }`}
          >
            {feedback.message}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
