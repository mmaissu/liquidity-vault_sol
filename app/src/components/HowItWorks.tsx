export default function HowItWorks() {
  return (
    <section className="card">
      <details>
        <summary>
          <strong>Как это работает</strong>
        </summary>
        <ul className="how">
          <li>
            <strong>Что такое share.</strong> Share это ваша доля в vault, как билет в общий котёл. Цена одного
            share считается так: всё, что внесено в vault (total_tokens), делим на количество выпущенных shares
            (total_shares). Сейчас это число видно в блоке «Vault» выше.
          </li>
          <li>
            <strong>Внесли и вывели.</strong> Когда вы вносите TKA, vault выпускает вам shares по текущей цене.
            Когда выводите, shares сжигаются, и вы получаете TKA обратно по цене на тот момент.
          </li>
          <li>
            <strong>Откуда рост.</strong> Часть средств vault работает в позиции Raydium и зарабатывает комиссии.
            Комиссии увеличивают стоимость vault, поэтому цена одного share со временем растёт, а количество
            ваших shares остаётся прежним.
          </li>
          <li>
            <strong>Почему вывод бывает ограничен.</strong> Если часть TKA сейчас находится в позиции Raydium,
            в хранилище vault может быть меньше, чем вы хотите вывести. Тогда нужно подождать, пока администратор
            закроет позицию и вернёт средства в хранилище.
          </li>
        </ul>
      </details>
    </section>
  )
}