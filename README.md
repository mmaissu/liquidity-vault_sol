# Liquidity Vault

> Capstone-проект курса Solana (неделя 14). Сеть: **Solana devnet** · Program ID: `25exdZUmhe6Xah5wxHrXf1w851F3Da36tb4W2E6fG6L4`

Liquidity Vault — общий «сейф» для токенов на Solana. Пользователь вносит токен TKA и получает share-токены — свою долю в сейфе. Администратор размещает средства сейфа в пуле Raydium, где они зарабатывают комиссии с обменов других людей. Всё делается в браузере через кошелёк Phantom или Solflare, без терминала.

## Проблема

Чтобы зарабатывать на комиссиях децентрализованной биржи, нужно самому разбираться в пулах ликвидности, выбирать ценовой диапазон и следить за позицией. Для обычного человека это сложно и рискованно.

## Решение

Пользователь просто вносит токены в vault и получает shares. Управлением занимается администратор: он открывает позицию в CLMM-пуле Raydium, собирает комиссии и переставляет позицию, когда цена уходит. Все правила записаны в программе на Solana: средства лежат в хранилищах, которыми управляет только программа, а доля каждого пользователя видна по его shares.

## Возможности

| Возможность | Кто | Описание |
|---|---|---|
| Подключение кошелька | все | Phantom или Solflare в режиме devnet |
| Тестовый SOL | пользователь | кнопка «Получить 1 тестовый SOL» (airdrop в devnet) |
| Состояние vault | все | сколько внесено, сколько shares, цена одного share, балансы хранилищ |
| Карточка пользователя | пользователь | создаётся один раз, хранит, сколько внесено и сколько shares |
| Внести | пользователь | TKA уходят в хранилище vault, пользователь получает shares; быстрые кнопки 25/50/75/100% |
| Вывести | пользователь | shares сжигаются, TKA возвращаются по текущей цене share |
| Статус транзакции | все | ожидание → успех со ссылкой на Explorer или ошибка с логами; история за сессию |
| Позиции Raydium | администратор | открыть позицию в диапазоне «цена ± %», собрать комиссии, закрыть позицию |
| Обмен | администратор | TKA ↔ TKB через пул Raydium с защитой от проскальзывания 1% |
| Пауза | администратор | поставить vault на паузу; у пользователей кнопки блокируются |

## Как проходит депозит и вывод

```mermaid
sequenceDiagram
    actor U as Пользователь
    participant A as Веб-приложение
    participant W as Phantom / Solflare
    participant P as Программа simple_vault
    participant V as Хранилище vault
    U->>A: Ввести сумму TKA, нажать «Внести»
    A->>W: Подписать deposit
    W->>P: Транзакция
    P->>V: TKA из кошелька → хранилище vault
    P-->>U: Выпустить shares (по цене share)
    P->>P: Обновить учёт vault и карточку пользователя
    A-->>U: Статус и ссылка на Solana Explorer
    U->>A: Ввести количество shares, нажать «Вывести»
    A->>W: Подписать withdraw
    W->>P: Транзакция
    P->>P: Сжечь shares пользователя
    P->>V: TKA из хранилища → кошелёк пользователя
    A-->>U: Статус и ссылка на Solana Explorer
```

## Как администратор размещает средства

```mermaid
sequenceDiagram
    actor Ad as Администратор
    participant A as Веб-приложение
    participant W as Phantom
    participant P as Программа simple_vault
    participant R as Пул Raydium CLMM
    Ad->>A: Диапазон «цена ± 10%» и сумма TKB
    A->>A: Рассчитать тики и ликвидность (Raydium SDK)
    A->>W: Подписать «Открыть позицию»
    W->>P: Транзакция
    P->>R: TKA и TKB из хранилищ vault → позиция в пуле
    R-->>P: NFT позиции принадлежит vault
    Note over R: Обмены других людей в пуле приносят комиссии
    Ad->>A: «Собрать комиссии» или «Закрыть позицию»
    A->>W: Подписать
    W->>P: Транзакция
    P->>R: Забрать комиссии / вывести ликвидность
    R-->>P: Токены возвращаются в хранилища vault
```

## Аккаунты

```mermaid
flowchart LR
    U[Пользователь] -->|вносит TKA| VT[(Хранилище TKA)]
    SM[Станок share-токенов] -->|выпускает| US[Shares пользователя]
    U --- UC[Карточка пользователя]
    VS{vault_state — паспорт vault} -->|управляет| VT
    VS -->|управляет| VB[(Хранилище TKB)]
    VS -->|управляет| SM
    VS -->|владеет| POS[Позиция в пуле Raydium]
    VT <-->|токены| POS
    VB <-->|токены| POS
```

| Аккаунт | Простыми словами | Кто управляет |
|---|---|---|
| `vault_state` | «Паспорт» vault: кто администратор, какой токен принимается, сколько всего внесено и выпущено shares, стоит ли пауза | программа; менять настройки может только администратор |
| `vault_tokens` | Хранилище токенов TKA, внесённых пользователями | только программа |
| `vault_second` | Хранилище второго токена пула (TKB) | только программа |
| `share_mint` | «Станок» share-токенов: печатает их при депозите, сжигает при выводе | только программа |
| `user_card` | Личная карточка: сколько пользователь внёс, сколько у него shares, когда создана | пользователь (создаёт и закрывает) |
| NFT позиции Raydium | «Квитанция» о доле vault в пуле Raydium | vault (`vault_state`) |

<details>
<summary>Для разработчиков: адреса PDA и инструкции программы</summary>

| Аккаунт | Seeds |
|---|---|
| `vault_state` | `["vault", token_mint]` |
| `vault_tokens` | `["vault_tokens", token_mint]` |
| `share_mint` | `["share_mint", token_mint]` |
| `vault_second` | `["vault_second", vault_state, second_mint]` |
| `user_card` | `["user_card", vault_state, user]` |

| Инструкция | Кто | Что делает |
|---|---|---|
| `initialize_vault` | админ | создаёт `vault_state`, хранилище TKA и `share_mint` |
| `create_user_card` / `close_user_card` | пользователь | личная карточка; закрыть можно только без shares (`CardHasShares`) |
| `deposit(amount)` | пользователь | TKA → vault, выпуск shares: `amount × total_shares / total_tokens` (первый депозит 1:1) |
| `withdraw(shares)` | пользователь | сжигание shares, TKA обратно: `shares × total_tokens / total_shares` |
| `set_paused` | админ | пауза vault |
| `init_second_storage` | админ | хранилище для второго токена пула (TKB) |
| `swap(amount_in, minimum_amount_out, sqrt_price_limit)` | админ | обмен через Raydium CLMM `swap_v2`, обязательный минимум |
| `open_raydium_position(...)` | админ | позиция в CLMM-пуле, NFT получает `vault_state`, лимиты `amount_0_max` / `amount_1_max` |
| `collect_fees` | админ | сбор комиссий позиции (`decrease_liquidity_v2` с ликвидностью 0) |
| `close_raydium_position(min0, min1)` | админ | вывод всей ликвидности с минимумами и сжигание NFT |

</details>

## Адреса (devnet)

| Что | Адрес |
|---|---|
| Программа `simple_vault` | [`25exdZUmhe6Xah5wxHrXf1w851F3Da36tb4W2E6fG6L4`](https://explorer.solana.com/address/25exdZUmhe6Xah5wxHrXf1w851F3Da36tb4W2E6fG6L4?cluster=devnet) |
| `vault_state` (PDA) | [`AhcvxRaZ7Pbs3zZNug3FCD6wdgvD5djteBvpj5RqW43q`](https://explorer.solana.com/address/AhcvxRaZ7Pbs3zZNug3FCD6wdgvD5djteBvpj5RqW43q?cluster=devnet) |
| Хранилище TKA `vault_tokens` | [`4jfw68Db59tUdea3Vc1nTdPwMPupRFuBPz5ozq9swBGR`](https://explorer.solana.com/address/4jfw68Db59tUdea3Vc1nTdPwMPupRFuBPz5ozq9swBGR?cluster=devnet) |
| Хранилище TKB `vault_second` | [`6xSU2MscpcFgCoXCkPFCkv4cetumbwogmc26eAfTexp9`](https://explorer.solana.com/address/6xSU2MscpcFgCoXCkPFCkv4cetumbwogmc26eAfTexp9?cluster=devnet) |
| Администратор | `2X4SLNfrSiUYo8fUjemdsvH2KJdwbtWQrTvmHt2EpLyH` |
| Токен TKA (токен vault) | `58yZV9EGzxW1b7xBhMKC7VAMq5599VCdhMQ351eqmGyR` |
| Токен TKB (второй токен пула) | `trXbiGdDwxDCpKotLVBns8ueu1aagEwjb17YFT3XN3e` |
| CLMM-пул Raydium TKB/TKA (0,25%) | [`5Bpew1UyKwP9YcZNxS4XhouCc5inW4ooF7MeCRYSZwZp`](https://explorer.solana.com/address/5Bpew1UyKwP9YcZNxS4XhouCc5inW4ooF7MeCRYSZwZp?cluster=devnet) |
| Raydium CLMM (devnet) | `DRayAUgENGQBKVaX8owNhgzkEDyoHTGVEGHVJT1E9pfH` |

## Как запустить

Нужно: Node.js 20+, браузер с Phantom или Solflare.

```bash
git clone https://github.com/mmaissu/liquidity-vault_sol.git
cd liquidity-vault_sol/app
npm install
npm run dev
```

Открыть http://localhost:5173.

1. В кошельке включить devnet (Phantom: Настройки → Developer Settings → Testnet Mode → Solana Devnet).
2. Получить devnet SOL: https://faucet.solana.com.
3. TKA — тестовый токен проекта; для проверки его присылает администратор (`spl-token transfer 58yZV9EGzxW1b7xBhMKC7VAMq5599VCdhMQ351eqmGyR <сумма> <адрес> --fund-recipient -u devnet`).
4. Подробная инструкция со скриншотами: [docs/USER_GUIDE.md](docs/USER_GUIDE.md).
5. Вкладка «Пользователь»: «Создать карточку» → «Внести» → «Вывести».
6. Вкладка «Администратор» доступна только кошельку администратора.

Сборка и деплой программы (WSL, Anchor 0.31.1): `anchor build`, затем `anchor deploy --provider.cluster devnet`. IDL для фронтенда — `target/idl/simple_vault.json`, он скопирован в `app/src/idl.ts`.

## Проверка через интерфейс (devnet)

**Пользователь** (Phantom `9tzhMUHUA92F9cieLFx8VHND2VKe7z3XVwRTtyZ8FgJa`):

| Действие | Транзакция |
|---|---|
| Создать карточку | [49LKjoQV…](https://explorer.solana.com/tx/49LKjoQVZwg3LgNuDRufuPYNdqJamC3JEkNs7HXXbdZZabo4ZPaGUqsqMbMH15QadPWk9PUqZ8a9yXFTgyz8PUdH?cluster=devnet) |
| Внести 20 TKA → 20 shares | [4qDhL2s8…](https://explorer.solana.com/tx/4qDhL2s83YiwNwKbfFQ9U2KNwJ6MUg9GiK9B1agiXs8kU2ubXyop28stppMPKMccBzxtuwggKg7VpLdZnrkkkmuC?cluster=devnet) |
| Вывести 5 shares → 5 TKA | [3FoNaCHM…](https://explorer.solana.com/tx/3FoNaCHM4qkDhzMnsD7Nir7psEFfNqfMCv9AFyD7U3CzxDVNLVxphWkdRhQxfqr4xSjnvV5dDpd4oA3xCXycvLkX?cluster=devnet) |
| Закрыть карточку (проверка) | [2moUdVkp…](https://explorer.solana.com/tx/2moUdVkpHe7ZbQJm4rJcWk4wCuMfR8wPyaxewWaX5STn45dGA7KvgcRmRPNzaxLDg5CL3zHbPR8gVbCmDcS7D2Q8?cluster=devnet) |

**Администратор** (`2X4SLNfrSiUYo8fUjemdsvH2KJdwbtWQrTvmHt2EpLyH`):

| Действие | Транзакция |
|---|---|
| Собрать комиссии | [47Ku9hU7…](https://explorer.solana.com/tx/47Ku9hU7SW2v3A6UTA1GeF76Hgmjj11c7y53QWuGzf9LeUndAZKPeLRkrr9wB1iJEjhHD23qTZEnCzfDr3eS9YyG?cluster=devnet) |
| Обмен 1 TKA → 108,79 TKB | [65gEBWDW…](https://explorer.solana.com/tx/65gEBWDWhcBXGMJk1PbS2jDkyL2KAKVvjSuqdSZPU6WKKeUUVe8e2RCfB8477bprYAH2jLPGK89h6YoKNgRmfdXv?cluster=devnet) |
| Закрыть позицию | [63WEVbbw…](https://explorer.solana.com/tx/63WEVbbwGHSkyojD6SjHrtBQ7ReroQYdXBWZCKKxNRJyNy65ANXhZ9mFTZDCtUPRsz4qLG4Xj7QARvdap9QsDUwT?cluster=devnet) |
| Открыть позицию (97,88 – 120,03 TKB за 1 TKA) | [2dzGUbys…](https://explorer.solana.com/tx/2dzGUbysHUUM8xobk9ZVtEdS1YjeeYkYUPncGGYEhSCyo4cQ2eQSvBtY841KBmQqtqTN1ZgXNZ6oN8qBMzJX2mJQ?cluster=devnet) |
| Пауза vault и снятие паузы | вкладка «Администратор» → «Пауза vault» |

**Второй пользователь** (Асемжан, кнопки 25/50/75/100%):

| Действие | Транзакция |
|---|---|
| Внести | [BSUYwjan…](https://explorer.solana.com/tx/BSUYwjan5iT8wvTEpdzXqWwfcj9UGYi3iBmaeSbzF3D9jYuSSZFXDkTEod967GjHVp8txxeMGyR4qFgF8EdMfe8?cluster=devnet) |
| Вывести | [8G9HJx8z…](https://explorer.solana.com/tx/8G9HJx8zCM9xKraUJVQyiG8C36uLorpPqZsM3Uc9pUDHC15SabAkh68Rq6Dy9KW8oLQYUS7BREYutqdom7B71Mm?cluster=devnet) |

## Проверка пользователем

Сценарий обычного пользователя пройден вручную в Phantom (devnet): получить SOL → создать карточку → внести (кнопка 50%) → вывести (кнопка 100%). Пошаговая инструкция со скриншотами: [docs/USER_GUIDE.md](docs/USER_GUIDE.md).

| Действие | Транзакция |
|---|---|
| Получить 1 тестовый SOL (кнопка «Получить 1 тестовый SOL») | см. скриншот docs/screenshots/03-faucet.png |
| Создать карточку | [Explorer](https://explorer.solana.com/tx/3SPWtGVWLPqR9mUGM48mdYjiAYac3mueEbAZhPVgt9rx6A8FQvfxy8g7nvHVwDCwb66LurRt5AvaVCxQyrZ8YQdS?cluster=devnet) |
| Внести (кнопка 50%) | [Explorer](https://explorer.solana.com/tx/42m7UJFnyb1aPNBLSqkidTsMHbhZLTv2DAvx5qFvnrciXBRuKjneNqYDYYMvkCf7dZMYEHcfZ8LHQHnjWR5HzJ8i?cluster=devnet) |
| Вывести (кнопка 100%) | [Explorer](https://explorer.solana.com/tx/5QJwib9neabTDsLHgBpsipUZFE8EmxBxxScsKdQRfeYU1LteSZFpJr4UjVxauAmyrspPHZHdvqB54DWKpAUTr4WY?cluster=devnet) |

## Структура репозитория

```
programs/simple_vault/src/      программа (Anchor 0.31.1)
  lib.rs                        vault, карточки, депозит, вывод, пауза
  instructions/swap.rs          второе хранилище, обмен через Raydium
  instructions/open_position.rs открытие позиции
  instructions/close_position.rs сбор комиссий, закрытие позиции
tests/                          тесты программы
scripts/week13/                 скрипты недели 13 (позиция, обмены трейдера, ребалансировка)
app/                            веб-интерфейс (React + Vite)
  src/App.tsx                   страница пользователя, статус и история транзакций
  src/Admin.tsx                 страница администратора
  src/components/               AmountPresets, HowItWorks, PauseControl, Faucet
docs/                           инструкция пользователя (USER_GUIDE.md) и скриншоты
  src/raydium.ts                расчёты Raydium CLMM
  src/vault.ts                  адреса и PDA
```

Стек: Anchor 0.31.1, Rust; React 19, Vite, TypeScript; `@solana/web3.js` 1.x, Wallet Adapter, `@coral-xyz/anchor`, `@solana/spl-token`, Raydium SDK v2.

## Упрощения

- `total_tokens` учитывает только TKA, внесённые пользователями. TKB и токены в позиции Raydium в цену share не входят.
- Пока средства лежат в позиции Raydium, вывести можно только TKA из хранилища vault. Если его не хватает, интерфейс предупреждает, и администратор сначала закрывает позицию и меняет TKB обратно в TKA.
- Rent за NFT позиции после закрытия остаётся на PDA `vault_state`.

## Команда

| Участник | Ответственность |
|---|---|
| **Майра** ([@mmaissu](https://github.com/mmaissu)) | Разработка смарт-контракта, интеграция Raydium CLMM, основа веб-интерфейса |
| **Коркем** ([@korkem-seytbek](https://github.com/korkem-seytbek)) | Разработка фронтенда (дизайн, адаптивность, логотип) — [PR #1](https://github.com/mmaissu/vault-dev/pull/1) |
| **Асемжан** ([@assemmin](https://github.com/assemmin)) | Разработка фронтенда (удобство пользователя: кнопки сумм, блок «Как это работает») — [PR #2](https://github.com/mmaissu/vault-dev/pull/2) |
| **Аника** ([@anika6457-sys](https://github.com/anika6457-sys)) | Разработка фронтенда (пауза vault для администратора и пользователя) — [PR #3](https://github.com/mmaissu/vault-dev/pull/3) |
| **Мари** ([@wvri](https://github.com/wvri)) | Документация (инструкция пользователя со скриншотами — [docs/USER_GUIDE.md](docs/USER_GUIDE.md)), кнопка тестового SOL — [PR #4](https://github.com/mmaissu/vault-dev/pull/4) |

История разработки: [mmaissu/vault-dev](https://github.com/mmaissu/vault-dev) (ветки `week-8` … `week-14` и Pull Request'ы участников); ветка `week-14` перенесена сюда со всей историей коммитов.

## Чек-лист готовности

- [x] Программа в devnet, адрес указан в README.
- [x] Через интерфейс работают основные действия: карточка, внести, вывести; обмен, комиссии, закрытие и открытие позиции.
- [x] В репозитории нет ключей и seed-фраз (проверка `*keypair*` перед каждым коммитом).
- [x] У каждого участника есть свои коммиты (см. раздел «Команда» и историю коммитов).
