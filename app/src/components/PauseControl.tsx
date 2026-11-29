import type { PublicKey } from '@solana/web3.js'
import { VAULT_STATE } from '../vault'

type Props = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  program: any
  admin: PublicKey
  paused: boolean
  run: (label: string, send: () => Promise<string>) => Promise<boolean>
  busy: boolean
}

export default function PauseControl({ program, admin, paused, run, busy }: Props) {
  const toggle = () => {
    const next = !paused
    run(next ? 'Поставить vault на паузу' : 'Снять паузу с vault', () =>
      program.methods
        .setPaused(next)
        .accountsPartial({ admin, vaultState: VAULT_STATE })
        .rpc(),
    )
  }

  return (
    <section className="card">
      <h2>Пауза vault</h2>
      <p>
        Статус: <strong>{paused ? 'на паузе' : 'работает'}</strong>
      </p>
      <p className="muted small">Пока vault на паузе, пользователи не могут вносить и выводить токены.</p>
      <button className={paused ? 'secondary' : 'primary'} onClick={toggle} disabled={busy}>
        {paused ? 'Снять паузу' : 'Поставить на паузу'}
      </button>
    </section>
  )
}