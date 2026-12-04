'use client'

import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Loader2, Trash2, Wallet } from 'lucide-react'
import { ethers } from 'ethers'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { switchToTestNetwork, TEST_NETWORKS, type TestChainId } from '@/lib/blockchain-networks'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { api } from '@/lib/api'

type MetaMaskWindow = Window & typeof globalThis & {
    ethereum?: {
        request: (args: { method: string; params?: any[] }) => Promise<any>
        on?: (event: string, callback: (...args: any[]) => void) => void
        removeListener?: (event: string, callback: (...args: any[]) => void) => void
    }
}

export function ContractDeploySection({ onConfigChanged }: { onConfigChanged: () => void }) {
    const [walletAddress, setWalletAddress] = useState('')
    const [savedWalletAddress, setSavedWalletAddress] = useState('')
    const [contractAddress, setContractAddress] = useState('')
    const [selectedChainId, setSelectedChainId] = useState<TestChainId>('421614')
    const [loadingInstitutionConfig, setLoadingInstitutionConfig] = useState(true)
    const [loading, setLoading] = useState(false)
    const [forgettingContract, setForgettingContract] = useState(false)
    const [forgetDialogOpen, setForgetDialogOpen] = useState(false)
    const [connecting, setConnecting] = useState(false)
    const [status, setStatus] = useState('')
    const [error, setError] = useState('')

    const ethereum = useMemo(() => {
        if (typeof window === 'undefined') return null
        return (window as MetaMaskWindow).ethereum ?? null
    }, [])

    useEffect(() => {
        const carregarContrato = async () => {
        try {
            const response = await api.get('/institutions/me')
            setContractAddress(response.data?.institution?.contractAddress || '')
            setSavedWalletAddress(response.data?.institution?.walletAddress || '')
            const chainId = String(response.data?.institution?.chainId || '421614')
            if (Object.hasOwn(TEST_NETWORKS, chainId)) {
                setSelectedChainId(chainId as TestChainId)
            }
        } catch {
            setContractAddress('')
            setSavedWalletAddress('')
        } finally {
            setLoadingInstitutionConfig(false)
        }
        }

        carregarContrato()
    }, [])

    useEffect(() => {
        if (!ethereum?.on) return

        const handleAccountsChanged = (accounts: string[]) => {
        setWalletAddress(accounts[0] || '')
        }

        ethereum.on('accountsChanged', handleAccountsChanged)

        return () => {
        ethereum.removeListener?.('accountsChanged', handleAccountsChanged)
        }
    }, [ethereum])

    const connectWallet = async () => {
        if (!ethereum) {
        setError('MetaMask não detectado. Instale a extensão e tente novamente.')
        return
        }

        try {
        setConnecting(true)
        setError('')
        const provider = new ethers.BrowserProvider(ethereum)
        const accounts = await provider.send('eth_requestAccounts', [])
        setWalletAddress(accounts[0] || '')
        } catch (err: any) {
        setError(err?.message || 'Não foi possível conectar à carteira.')
        } finally {
        setConnecting(false)
        }
    }

    const deployContract = async () => {
        if (!ethereum) {
            setError('MetaMask não detetado. Instale a extensão e tente novamente.')
            return
        }

        try {
            setLoading(true)
            setError('')
            setStatus('')

            const accounts = await ethereum.request({ method: 'eth_requestAccounts' })
            if (!accounts[0]) {
                throw new Error('Conecte uma carteira MetaMask para implantar o contrato.')
            }
            setWalletAddress(accounts[0])

            const network = TEST_NETWORKS[selectedChainId]
            setStatus(`A mudar para ${network.chainName} (${network.layer})...`)
            await switchToTestNetwork(ethereum, selectedChainId)

            setStatus('A preparar o contrato...')
            const provider = new ethers.BrowserProvider(ethereum)
            const signer = await provider.getSigner()
            const deployingWalletAddress = await signer.getAddress()
            const artifactResponse = await api.get('/institutions/contract-artifact')

            const factory = new ethers.ContractFactory(artifactResponse.data.abi, artifactResponse.data.bytecode, signer)
            
            setStatus('Por favor, aprove a transação no MetaMask...')
            const contract = await factory.deploy()
            
            setStatus('A aguardar a confirmação na blockchain...')
            await contract.waitForDeployment()

            const deployedAddress = await contract.getAddress()

            setStatus('A guardar o endereço no servidor...')
            await api.post('/institutions/contract-address', {
                contractAddress: deployedAddress,
                walletAddress: deployingWalletAddress,
                chainId: Number(selectedChainId),
            })

            setContractAddress(deployedAddress)
            setSavedWalletAddress(deployingWalletAddress)
            onConfigChanged()
            setStatus(`Contrato implantado com sucesso na ${network.chainName} (${network.layer})!`)
        } catch (err: any) {
            // Captura erros de rede ou rejeição pelo utilizador
            setError(err?.message || 'Não foi possível implantar o contrato.')
            setStatus('')
        } finally {
            setLoading(false)
        }
    }

    const forgetContract = async () => {
        try {
            setForgettingContract(true)
            setError('')
            await api.delete('/institutions/contract-address')
            setContractAddress('')
            onConfigChanged()
            setStatus('Endereço do contrato removido do sistema.')
            setForgetDialogOpen(false)
        } catch (err: any) {
            setError(err?.message || 'Não foi possível remover o endereço do contrato.')
        } finally {
            setForgettingContract(false)
        }
    }

    return (
        <Card className="bg-card border-border">
        <CardHeader>
            <CardTitle className="flex items-center gap-2 text-foreground">
            <Wallet className="h-5 w-5 text-primary" />
            Contrato institucional
            </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
            Ambiente de testes: escolha a rede L1 ou L2 para implantar o contrato acadêmico da instituição.
            </p>

            <label className="block max-w-sm space-y-2 text-sm font-medium text-foreground">
                Rede de teste
                <select
                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                    value={selectedChainId}
                    onChange={(event) => {
                        setSelectedChainId(event.target.value as TestChainId)
                        setError('')
                        setStatus('')
                    }}
                    disabled={loading || loadingInstitutionConfig || Boolean(contractAddress)}
                >
                    <option value="11155111">Ethereum Sepolia (L1)</option>
                    <option value="421614">Arbitrum Sepolia (L2)</option>
                </select>
                <span className="block text-xs font-normal text-muted-foreground">
                    L1 e L2 são redes de teste separadas; use Sepolia ETH na rede escolhida.
                </span>
            </label>

            <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={connectWallet} disabled={connecting || loading}>
                {connecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wallet className="mr-2 h-4 w-4" />}
                {walletAddress ? 'Trocar carteira' : 'Conectar MetaMask'}
            </Button>

            <Button
                onClick={deployContract}
                disabled={loading || connecting || loadingInstitutionConfig || Boolean(savedWalletAddress.trim() && contractAddress.trim())}
            >
                {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
                Implantar contrato
            </Button>
            </div>

            {walletAddress && (
            <div className="rounded-md border border-border bg-muted/30 p-3 text-sm text-foreground">
                <span className="block text-xs uppercase tracking-wide text-muted-foreground mb-1">Carteira conectada</span>
                <span className="font-mono break-all">{walletAddress}</span>
            </div>
            )}

            {savedWalletAddress && (
                <div className="rounded-md border border-border bg-muted/30 p-3 text-sm text-foreground">
                    <span className="block text-xs uppercase tracking-wide text-muted-foreground mb-1">Carteira institucional salva</span>
                    <span className="font-mono break-all">{savedWalletAddress}</span>
                </div>
            )}

            {contractAddress && (
            <div className="space-y-3 rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">
                <div>
                    <span className="block text-xs uppercase tracking-wide mb-1">
                        Contrato salvo · {TEST_NETWORKS[selectedChainId].chainName} ({TEST_NETWORKS[selectedChainId].layer})
                    </span>
                    <span className="font-mono break-all">{contractAddress}</span>
                </div>
                <AlertDialog open={forgetDialogOpen} onOpenChange={setForgetDialogOpen}>
                    <AlertDialogTrigger asChild>
                        <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={loading || forgettingContract}
                        >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Esquecer contrato
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle className="flex items-center gap-2">
                                <AlertTriangle className="h-5 w-5 text-destructive" />
                                Esquecer este contrato?
                            </AlertDialogTitle>
                            <AlertDialogDescription>
                                O endereço será removido do sistema e a instituição deixará de usar este contrato pelo painel.
                                Esta ação não pode ser desfeita por aqui. O contrato e os registros já gravados continuarão
                                existindo na blockchain e não serão apagados.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel disabled={forgettingContract}>
                                Cancelar
                            </AlertDialogCancel>
                            <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                disabled={forgettingContract}
                                onClick={(event) => {
                                    event.preventDefault()
                                    void forgetContract()
                                }}
                            >
                                {forgettingContract && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Sim, esquecer contrato
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </div>
            )}

            {status && (
            <p className="text-sm text-emerald-600 dark:text-emerald-400">{status}</p>
            )}

            {error && (
            <p className="text-sm text-red-500">{error}</p>
            )}
        </CardContent>
        </Card>
    )
}
