import { Helmet } from 'react-helmet-async';
import Nav from '../components/Nav';
import Footer from '../components/Footer';

const sections = [
  { id: 'operator', title: '1. Оператор персональных данных' },
  { id: 'categories', title: '2. Категории обрабатываемых данных' },
  { id: 'purposes', title: '3. Цели обработки' },
  { id: 'legal-basis', title: '4. Правовые основания' },
  { id: 'order', title: '5. Порядок и условия обработки' },
  { id: 'third-parties', title: '6. Третьи лица' },
  { id: 'cross-border', title: '7. Трансграничная передача данных' },
  { id: 'retention', title: '8. Сроки хранения' },
  { id: 'rights', title: '9. Права субъектов персональных данных' },
  { id: 'security', title: '10. Меры защиты' },
  { id: 'cookies', title: '11. Файлы cookie' },
  { id: 'changes', title: '12. Изменение политики' },
  { id: 'contacts', title: '13. Контакты' },
];

const Privacy = () => (
  <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
    <Helmet>
      <title>Политика конфиденциальности — Transcriber Pro</title>
      <meta name="description" content="Политика обработки персональных данных Transcriber Pro в соответствии с ФЗ-152." />
    </Helmet>
    <Nav />

    <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
      <h1 className="text-3xl font-bold text-text-primary mb-2">Политика конфиденциальности</h1>
      <p className="text-sm text-text-tertiary mb-2">Дата последнего обновления: 28 мая 2026 г.</p>
      <p className="text-sm text-text-secondary mb-8">
        Настоящая Политика конфиденциальности составлена в соответствии с требованиями
        Федерального закона от 27.07.2006 № 152-ФЗ «О персональных данных» и определяет
        порядок обработки и защиты персональных данных пользователей сервиса Transcriber Pro.
      </p>

      <nav className="bg-bg-secondary rounded-xl border border-border-secondary p-5 mb-10">
        <p className="text-sm font-semibold text-text-primary mb-3">Содержание</p>
        <ul className="space-y-1.5">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="text-sm text-accent hover:underline">{s.title}</a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-8 text-text-secondary leading-relaxed text-sm">

        <section id="operator">
          <h2 className="text-xl font-semibold text-text-primary mb-3">1. Оператор персональных данных</h2>
          <p className="mb-3">
            Оператором персональных данных является:{' '}
            <span className="font-medium text-text-primary">[ИП Иванов Иван Иванович, ОГРНИП: 000000000000000, ИНН: 000000000000]</span>
            {' '}(далее — «Оператор», «мы»).
          </p>
          <p>
            Номер регистрации в Роскомнадзоре в качестве оператора персональных данных:&nbsp;
            <span className="font-medium text-text-primary">[подаётся уведомление]</span>.
          </p>
        </section>

        <section id="categories">
          <h2 className="text-xl font-semibold text-text-primary mb-3">2. Категории обрабатываемых данных</h2>
          <p className="mb-3">Мы обрабатываем следующие персональные данные:</p>
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li><strong className="text-text-primary">Идентификационные данные:</strong> адрес электронной почты, имя (отображаемое имя, если указано).</li>
            <li><strong className="text-text-primary">Данные аутентификации:</strong> хеш пароля (пароль в открытом виде не хранится), токены сессий.</li>
            <li><strong className="text-text-primary">Контентные данные:</strong> загружаемые аудиофайлы, результаты транскрипции, аннотации.</li>
            <li><strong className="text-text-primary">Технические данные:</strong> IP-адрес, сведения об устройстве/браузере, данные о сессиях, временны́е метки активности.</li>
            <li><strong className="text-text-primary">Платёжные данные:</strong> факт и дата оплаты, идентификатор заказа (полные реквизиты карты не обрабатываются и не хранятся нами — они передаются напрямую платёжному сервису Prodamus).</li>
          </ul>
          <p className="mt-3">Специальные категории персональных данных (расовое/этническое происхождение, состояние здоровья, биометрия и пр.) нами не обрабатываются.</p>
        </section>

        <section id="purposes">
          <h2 className="text-xl font-semibold text-text-primary mb-3">3. Цели обработки</h2>
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li>Регистрация и аутентификация пользователей.</li>
            <li>Предоставление услуги автоматической транскрипции аудио.</li>
            <li>Обработка платежей и управление подписками.</li>
            <li>Рассылка уведомлений о состоянии транскрипции и превышении лимита.</li>
            <li>Техническая поддержка и рассмотрение обращений.</li>
            <li>Обеспечение безопасности, предотвращение мошенничества и злоупотреблений.</li>
            <li>Выполнение требований законодательства РФ.</li>
          </ul>
        </section>

        <section id="legal-basis">
          <h2 className="text-xl font-semibold text-text-primary mb-3">4. Правовые основания обработки</h2>
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li><strong className="text-text-primary">Согласие</strong> — при регистрации пользователь даёт согласие на обработку персональных данных (ФЗ-152, ст. 6, ч. 1, п. 1).</li>
            <li><strong className="text-text-primary">Договор</strong> — данные необходимы для исполнения договора об оказании услуг (Публичная оферта), стороной которого является пользователь (ФЗ-152, ст. 6, ч. 1, п. 5).</li>
            <li><strong className="text-text-primary">Законный интерес</strong> — обеспечение безопасности сервиса, выявление и предотвращение злоупотреблений (ФЗ-152, ст. 6, ч. 1, п. 5).</li>
          </ul>
        </section>

        <section id="order">
          <h2 className="text-xl font-semibold text-text-primary mb-3">5. Порядок и условия обработки</h2>
          <p className="mb-3">
            Обработка персональных данных осуществляется смешанным способом (с использованием
            средств автоматизации и без таковых). Передача персональных данных третьим лицам
            без согласия субъекта не производится, за исключением случаев, предусмотренных
            настоящей Политикой или законодательством РФ.
          </p>
          <p>
            Мы не продаём и не сдаём в аренду персональные данные пользователей.
          </p>
        </section>

        <section id="third-parties">
          <h2 className="text-xl font-semibold text-text-primary mb-3">6. Третьи лица, которым передаются данные</h2>
          <div className="space-y-4">
            <div className="border border-border-secondary rounded-xl p-4">
              <p className="font-semibold text-text-primary mb-1">Deepgram, Inc. (США)</p>
              <p>Провайдер технологии распознавания речи. Аудиофайл передаётся на серверы Deepgram исключительно для целей транскрипции. Хранение Deepgram не производит — данные используются только в момент обработки запроса. Подробнее: <a href="https://deepgram.com/privacy" className="text-accent hover:underline" target="_blank" rel="noopener noreferrer">deepgram.com/privacy</a>.</p>
            </div>
            <div className="border border-border-secondary rounded-xl p-4">
              <p className="font-semibold text-text-primary mb-1">Prodamus (Россия)</p>
              <p>Платёжный сервис. Обрабатывает платёжные данные пользователей при оплате подписки. Реквизиты карт нам не передаются.</p>
            </div>
            <div className="border border-border-secondary rounded-xl p-4">
              <p className="font-semibold text-text-primary mb-1">Почтовый провайдер</p>
              <p>Используется для отправки транзакционных писем (подтверждение email, уведомления о транскрипции, сброс пароля). Адрес email пользователя передаётся провайдеру только для целей доставки письма.</p>
            </div>
          </div>
        </section>

        <section id="cross-border">
          <h2 className="text-xl font-semibold text-text-primary mb-3">7. Трансграничная передача данных</h2>
          <p className="mb-3">
            В целях оказания услуги транскрипции аудиофайлы пользователей передаются компании
            Deepgram, Inc., зарегистрированной в Соединённых Штатах Америки. США не включены в
            перечень государств, обеспечивающих адекватную защиту персональных данных, утверждённый
            Роскомнадзором.
          </p>
          <p className="mb-3">
            Передача осуществляется на основании согласия пользователя, данного при регистрации,
            в соответствии с ч. 4 ст. 12 ФЗ-152. Отзыв согласия на трансграничную передачу
            означает невозможность оказания основной услуги транскрипции.
          </p>
          <p>
            Иная трансграничная передача персональных данных нами не осуществляется.
          </p>
        </section>

        <section id="retention">
          <h2 className="text-xl font-semibold text-text-primary mb-3">8. Сроки хранения</h2>
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li><strong className="text-text-primary">Аудиофайлы:</strong> автоматически удаляются через 7 дней после загрузки.</li>
            <li><strong className="text-text-primary">Транскрипции:</strong> хранятся до удаления пользователем или закрытия аккаунта.</li>
            <li><strong className="text-text-primary">Данные аккаунта (email, имя):</strong> хранятся до удаления аккаунта пользователем.</li>
            <li><strong className="text-text-primary">Технические логи:</strong> хранятся не более 90 дней.</li>
            <li><strong className="text-text-primary">Запись использованных email (антиабьюз):</strong> хранится бессрочно в обезличенном виде для предотвращения злоупотреблений бесплатным лимитом.</li>
            <li><strong className="text-text-primary">Данные о платежах:</strong> в соответствии с требованиями налогового законодательства РФ (не менее 5 лет).</li>
          </ul>
        </section>

        <section id="rights">
          <h2 className="text-xl font-semibold text-text-primary mb-3">9. Права субъектов персональных данных</h2>
          <p className="mb-3">В соответствии со ст. 14–17 ФЗ-152 вы вправе:</p>
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li><strong className="text-text-primary">Доступ:</strong> получить сведения об обрабатываемых персональных данных.</li>
            <li><strong className="text-text-primary">Исправление:</strong> потребовать уточнения неточных данных.</li>
            <li><strong className="text-text-primary">Удаление:</strong> удалить аккаунт и все связанные данные через раздел «Настройки → Опасная зона».</li>
            <li><strong className="text-text-primary">Ограничение обработки:</strong> потребовать прекращения обработки данных.</li>
            <li><strong className="text-text-primary">Отзыв согласия:</strong> отозвать ранее данное согласие на обработку персональных данных, направив запрос на <a href="mailto:privacy@transcriberpro.ru" className="text-accent hover:underline">privacy@transcriberpro.ru</a>. Отзыв согласия не влияет на законность обработки данных до момента отзыва.</li>
            <li><strong className="text-text-primary">Жалоба:</strong> обратиться в Роскомнадзор (rkn.gov.ru), если считаете, что ваши права нарушены.</li>
          </ul>
          <p className="mt-3">
            Для реализации прав направьте запрос на email:{' '}
            <a href="mailto:privacy@transcriberpro.ru" className="text-accent hover:underline">privacy@transcriberpro.ru</a>.
            Срок ответа — 30 дней.
          </p>
        </section>

        <section id="security">
          <h2 className="text-xl font-semibold text-text-primary mb-3">10. Меры по защите персональных данных</h2>
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li>Передача данных осуществляется по протоколу HTTPS/TLS.</li>
            <li>Пароли хранятся в виде криптографических хешей (bcrypt).</li>
            <li>Доступ к базе данных ограничен и требует аутентификации.</li>
            <li>Загруженные файлы хранятся в изолированном хранилище с уникальными идентификаторами.</li>
            <li>Регулярная ротация токенов сессий; все сессии можно завершить из настроек.</li>
          </ul>
        </section>

        <section id="cookies">
          <h2 className="text-xl font-semibold text-text-primary mb-3">11. Файлы cookie</h2>
          <p className="mb-3">
            Мы используем исключительно технические cookie, необходимые для работы сайта:
          </p>
          <ul className="list-disc list-inside space-y-1.5 pl-2">
            <li><strong className="text-text-primary">Сессионные токены (localStorage):</strong> JWT-токены для поддержания авторизованной сессии.</li>
            <li><strong className="text-text-primary">Настройки темы (localStorage):</strong> сохранение предпочтений светлой/тёмной темы.</li>
            <li><strong className="text-text-primary">Согласие с cookie (localStorage):</strong> флаг принятия уведомления о cookie.</li>
          </ul>
          <p className="mt-3">
            Аналитические, рекламные или маркетинговые cookie не используются. Отключить
            технические cookie можно в настройках браузера, однако это нарушит работу сервиса.
          </p>
        </section>

        <section id="changes">
          <h2 className="text-xl font-semibold text-text-primary mb-3">12. Изменение политики</h2>
          <p>
            Мы вправе вносить изменения в настоящую Политику. Новая редакция публикуется на
            данной странице с обновлённой датой. При существенных изменениях мы уведомим
            пользователей по email. Продолжение использования сервиса после вступления изменений
            в силу означает согласие с новой редакцией.
          </p>
        </section>

        <section id="contacts">
          <h2 className="text-xl font-semibold text-text-primary mb-3">13. Контакты</h2>
          <p className="mb-2">По вопросам обработки персональных данных обращайтесь:</p>
          <ul className="space-y-1">
            <li>Email: <a href="mailto:privacy@transcriberpro.ru" className="text-accent hover:underline">privacy@transcriberpro.ru</a></li>
            <li>Реквизиты оператора: <a href="/contacts" className="text-accent hover:underline">страница контактов</a></li>
          </ul>
        </section>

      </div>
    </div>

    <Footer />
  </div>
);

export default Privacy;
