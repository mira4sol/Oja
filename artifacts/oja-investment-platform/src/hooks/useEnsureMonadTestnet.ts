import { useEffect } from 'react'
import { useWallets } from '@privy-io/react-auth'
import { isMonadTestnetChain, monadTestnet } from '@/lib/chains'

export function useEnsureMonadTestnet() {
  const { wallets, ready } = useWallets()
  const fingerprint = wallets.map((wallet) => `${wallet.address}:${wallet.chainId}`).join('|')

  useEffect(() => {
    if (!ready) return
    for (const wallet of wallets) {
      if (isMonadTestnetChain(wallet.chainId)) continue
      void wallet.switchChain(monadTestnet.id).catch(() => undefined)
    }
  }, [ready, fingerprint])
}
