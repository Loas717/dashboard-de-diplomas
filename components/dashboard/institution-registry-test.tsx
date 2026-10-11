'use client'

import { useState, type FormEvent } from 'react'
import axios from 'axios'
import { isAddress } from 'ethers'
import { FlaskConical, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { api } from '@/lib/api'

export function InstitutionRegistryTest() {
  const [carteira, setCarteira] = useState('')
  const [nome, setNome] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const credenciar = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setMessage('')

    const carteiraNormalizada = carteira.trim()
    const nomeNormalizado = nome.trim()
    if (!isAddress(carteiraNormalizada)) {
      setError('Informe um endereço de carteira válido.')
      return
    }

    if (!nomeNormalizado) {
      setError('Informe o nome da instituição.')
      return
    }

    try {
      setLoading(true)
      const response = await api.post('/institutions/register_institution', {
        carteira: carteiraNormalizada,
        nome: nomeNormalizado,
      })
      setMessage(response.data?.message || 'Instituição credenciada com sucesso.')
    } catch (err: unknown) {
      if (axios.isAxiosError<{ error?: string }>(err)) {
        setError(err.response?.data?.error || err.message || 'Não foi possível credenciar a instituição.')
      } else if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('Não foi possível credenciar a instituição.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-xs text-muted-foreground">
          <FlaskConical className="h-3.5 w-3.5" />
          Credenciar instituição
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Credenciar instituição</DialogTitle>
          <DialogDescription>
            Ferramenta de teste: registra uma carteira como instituição reconhecida na blockchain.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={credenciar} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="registry-institution-name" className="text-sm font-medium">
              Nome da instituição
            </label>
            <Input
              id="registry-institution-name"
              value={nome}
              onChange={(event) => setNome(event.target.value)}
              placeholder="Ex.: Universidade de Teste"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="registry-institution-wallet" className="text-sm font-medium">
              Carteira da instituição
            </label>
            <Input
              id="registry-institution-wallet"
              value={carteira}
              onChange={(event) => setCarteira(event.target.value)}
              placeholder="0x..."
              autoComplete="off"
              spellCheck={false}
              required
              disabled={loading}
            />
          </div>

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {message && <p role="status" className="text-sm text-green-700">{message}</p>}

          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Aguardando confirmação...' : 'Credenciar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
