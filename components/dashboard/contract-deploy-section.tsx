'use client'

import { useEffect, useMemo, useState } from 'react'
import { CheckCircle2, Copy, Loader2, Wallet } from 'lucide-react'
import { ethers } from 'ethers'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { api } from '@/lib/api'

type MetaMaskWindow = Window & typeof globalThis & {
    ethereum?: {
        request: (args: { method: string; params?: any[] }) => Promise<any>
        on?: (event: string, callback: (...args: any[]) => void) => void
        removeListener?: (event: string, callback: (...args: any[]) => void) => void
    }
}

export function ContractDeploySection() {
    const [walletAddress, setWalletAddress] = useState('')
    const [savedWalletAddress, setSavedWalletAddress] = useState('')
    const [contractAddress, setContractAddress] = useState('')
    const [loadingInstitutionConfig, setLoadingInstitutionConfig] = useState(true)
    const [loading, setLoading] = useState(false)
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

    const garantirRedeArbitrum = async () => {
        if (!ethereum) return false
        const targetChainId = '0x66eee' 

        try {
            const currentChainId = await ethereum.request({ method: 'eth_chainId' })
            if (currentChainId === targetChainId) return true

            await ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: targetChainId }],
            })
            return true
        } catch (switchError: any) {
            if (switchError.code === 4902) {
                try {
                    await ethereum.request({
                        method: 'wallet_addEthereumChain',
                        params: [
                            {
                                chainId: targetChainId,
                                chainName: 'Arbitrum Sepolia Testnet',
                                nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
                                rpcUrls: ['https://arb-sepolia.g.alchemy.com/v2/fUReyL4yVuu8yBnfrEHKS'],
                                blockExplorerUrls: ['https://sepolia.arbiscan.io/'],
                            },
                        ],
                    })
                    return true
                } catch (addError) {
                    throw new Error('O utilizador rejeitou a adição da rede Arbitrum.')
                }
            }
            throw new Error('É necessário mudar para a rede Arbitrum para continuar.')
        }
    }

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

            if (!walletAddress) {
                await connectWallet()
            }

            // 1. Garante que está na Arbitrum antes de instanciar o provedor e assinar
            setStatus('A verificar a rede...')
            await garantirRedeArbitrum()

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
            })

            setContractAddress(deployedAddress)
            setSavedWalletAddress(deployingWalletAddress)
            setStatus('Contrato implantado com sucesso na Arbitrum!')
        } catch (err: any) {
            // Captura erros de rede ou rejeição pelo utilizador
            setError(err?.message || 'Não foi possível implantar o contrato.')
            setStatus('')
        } finally {
            setLoading(false)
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
            Conecte sua carteira MetaMask para implantar o mesmo contrato acadêmico da instituição e guardar o endereço no backend.
            </p>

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
            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">
                <span className="block text-xs uppercase tracking-wide mb-1">Contrato salvo</span>
                <span className="font-mono break-all">{contractAddress}</span>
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
