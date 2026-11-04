export const TEST_NETWORKS = {
  '11155111': {
    chainId: '0xaa36a7',
    chainName: 'Ethereum Sepolia',
    layer: 'L1',
    nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com'],
    blockExplorerUrls: ['https://sepolia.etherscan.io/'],
  },
  '421614': {
    chainId: '0x66eee',
    chainName: 'Arbitrum Sepolia',
    layer: 'L2',
    nativeCurrency: { name: 'Arbitrum Sepolia Ether', symbol: 'ETH', decimals: 18 },
    rpcUrls: ['https://sepolia-rollup.arbitrum.io/rpc'],
    blockExplorerUrls: ['https://sepolia.arbiscan.io/'],
  },
} as const

export type TestChainId = keyof typeof TEST_NETWORKS

type EthereumProvider = {
  request: (args: { method: string; params?: any[] }) => Promise<any>
}

export async function switchToTestNetwork(ethereum: EthereumProvider, chainId: TestChainId) {
  const network = TEST_NETWORKS[chainId]
  const currentChainId = await ethereum.request({ method: 'eth_chainId' })
  if (String(currentChainId).toLowerCase() === network.chainId) return

  try {
    await ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: network.chainId }],
    })
  } catch (switchError: any) {
    if (switchError.code !== 4902) {
      throw new Error(`Não foi possível mudar para ${network.chainName}.`)
    }

    try {
      await ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [network],
      })
    } catch {
      throw new Error(`A rede ${network.chainName} não foi adicionada à MetaMask.`)
    }
  }
}
