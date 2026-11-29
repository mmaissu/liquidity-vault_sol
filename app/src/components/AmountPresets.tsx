import { BN } from '@coral-xyz/anchor'
import { toUi } from '../vault'

const PERCENTS = [25, 50, 75, 100]

type Props = {
  balance: BN // баланс пользователя в «сырых» единицах
  onSelect: (value: string) => void // подставляет строку в поле ввода
  disabled?: boolean
}

export default function AmountPresets({ balance, onSelect, disabled }: Props) {
  return (
    <div className="presets">
      {PERCENTS.map((p) => (
        <button
          key={p}
          type="button"
          className="secondary"
          disabled={disabled || balance.isZero()}
          onClick={() => onSelect(toUi(balance.muln(p).divn(100)))}
        >
          {p}%
        </button>
      ))}
    </div>
  )
}