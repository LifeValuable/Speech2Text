import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Mail, Clock, MessageSquare } from 'lucide-react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import BugReportModal from '../components/BugReportModal';
import Button from '../components/ui/Button';

const Contacts = () => {
  const [showReport, setShowReport] = useState(false);

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col transition-colors duration-300">
      <Helmet>
        <title>Контакты — Transcriber Pro</title>
        <meta name="description" content="Контакты службы поддержки и реквизиты Transcriber Pro." />
      </Helmet>
      <Nav />

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-12">
        <h1 className="text-3xl font-bold text-text-primary mb-2">Контакты</h1>
        <p className="text-text-secondary mb-10">Мы всегда рады помочь</p>

        <div className="space-y-6">
          {/* Support */}
          <div className="bg-bg-secondary rounded-2xl border border-border-secondary p-6 space-y-4">
            <h2 className="text-base font-semibold text-text-primary">Служба поддержки</h2>

            <div className="flex items-start gap-3">
              <Mail size={18} className="text-accent mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-text-primary">Email</p>
                <a href="mailto:support@transcriberpro.ru" className="text-sm text-accent hover:underline">
                  support@transcriberpro.ru
                </a>
                <p className="text-xs text-text-tertiary mt-0.5">Основной адрес поддержки</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Clock size={18} className="text-accent mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-text-primary">Время ответа</p>
                <p className="text-sm text-text-secondary">В рабочие дни: до 24 часов</p>
                <p className="text-xs text-text-tertiary mt-0.5">Пн–Пт, 10:00–19:00 МСК</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <MessageSquare size={18} className="text-accent mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-text-primary">Сообщить об ошибке</p>
                <p className="text-sm text-text-secondary mb-2">
                  Нашли баг или что-то работает не так? Отправьте отчёт через встроенную форму.
                </p>
                <Button size="sm" variant="secondary" onClick={() => setShowReport(true)}>
                  Сообщить об ошибке
                </Button>
              </div>
            </div>
          </div>

          {/* Legal details */}
          <div className="bg-bg-secondary rounded-2xl border border-border-secondary p-6">
            <h2 className="text-base font-semibold text-text-primary mb-4">Реквизиты</h2>
            <div className="space-y-2 text-sm text-text-secondary">
              <div className="flex gap-3">
                <span className="w-32 shrink-0 text-text-tertiary">Наименование</span>
                <span className="text-text-primary font-medium">[ИП Иванов Иван Иванович]</span>
              </div>
              <div className="flex gap-3">
                <span className="w-32 shrink-0 text-text-tertiary">ОГРНИП</span>
                <span>[ОГРНИП]</span>
              </div>
              <div className="flex gap-3">
                <span className="w-32 shrink-0 text-text-tertiary">ИНН</span>
                <span>[ИНН]</span>
              </div>
              <div className="flex gap-3">
                <span className="w-32 shrink-0 text-text-tertiary">Адрес</span>
                <span>[юридический/почтовый адрес]</span>
              </div>
              <div className="flex gap-3">
                <span className="w-32 shrink-0 text-text-tertiary">Email</span>
                <a href="mailto:support@transcriberpro.ru" className="text-accent hover:underline">
                  support@transcriberpro.ru
                </a>
              </div>
              <div className="flex gap-3">
                <span className="w-32 shrink-0 text-text-tertiary">Оператор ПД</span>
                <span>Реестр РКН № [НОМЕР]</span>
              </div>
            </div>
            <p className="text-xs text-text-tertiary mt-4 bg-warning/10 border border-warning/30 rounded-lg p-3">
              Поля в квадратных скобках необходимо заполнить реальными реквизитами.
            </p>
          </div>

          {/* Documents */}
          <div className="bg-bg-secondary rounded-2xl border border-border-secondary p-6">
            <h2 className="text-base font-semibold text-text-primary mb-4">Документы</h2>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="/offer" className="text-accent hover:underline">Публичная оферта</a>
                {' '}— условия оказания услуг
              </li>
              <li>
                <a href="/privacy" className="text-accent hover:underline">Политика конфиденциальности</a>
                {' '}— обработка персональных данных
              </li>
            </ul>
          </div>
        </div>
      </main>

      <BugReportModal isOpen={showReport} onClose={() => setShowReport(false)} />
      <Footer />
    </div>
  );
};

export default Contacts;
