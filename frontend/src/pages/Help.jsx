import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Upload, Play, Type, Users, Scissors, Search,
  MousePointer2, Download, Keyboard, History, Table2,
  StickyNote, Eraser, BookOpen, Save, MapPin, Volume2,
  LayoutDashboard, Settings,
} from 'lucide-react';
import Nav from '../components/Nav';
import Footer from '../components/Footer';
import IllustrationUpload from '../components/help/IllustrationUpload';
import IllustrationPlayback from '../components/help/IllustrationPlayback';
import IllustrationWordEdit from '../components/help/IllustrationWordEdit';
import IllustrationSpeakers from '../components/help/IllustrationSpeakers';
import IllustrationSplit from '../components/help/IllustrationSplit';
import IllustrationSearch from '../components/help/IllustrationSearch';
import ShortcutsTable from '../components/help/ShortcutsTable';

const NAV_ITEMS = [
  { id: 'upload',      label: 'Загрузка и обработка',    icon: Upload },
  { id: 'playback',    label: 'Воспроизведение аудио',   icon: Play },
  { id: 'editing',     label: 'Редактирование слов',      icon: Type },
  { id: 'word-popup',  label: 'Редактор слова (расш.)',  icon: Type },
  { id: 'table-view',  label: 'Табличный вид',            icon: Table2 },
  { id: 'speakers',    label: 'Управление спикерами',     icon: Users },
  { id: 'paragraphs',  label: 'Абзацы',                  icon: Scissors },
  { id: 'annotations', label: 'Аннотации',               icon: StickyNote },
  { id: 'search',      label: 'Поиск и замена',           icon: Search },
  { id: 'fillers',     label: 'Слова-паразиты',           icon: Eraser },
  { id: 'selection',   label: 'Выделение слов',           icon: MousePointer2 },
  { id: 'export',      label: 'Экспорт и публикация',    icon: Download },
  { id: 'glossary',    label: 'Глоссарий',               icon: BookOpen },
  { id: 'saving',      label: 'Сохранение',              icon: Save },
  { id: 'shortcuts',   label: 'Горячие клавиши',         icon: Keyboard },
  { id: 'history',     label: 'Отмена и история',        icon: History },
  { id: 'tour',        label: 'Обучающий тур',           icon: MapPin },
  { id: 'dashboard',  label: 'Панель управления',        icon: LayoutDashboard },
  { id: 'settings',   label: 'Настройки аккаунта',       icon: Settings },
];

const K = ({ children }) => (
  <kbd className="px-1.5 py-0.5 rounded bg-bg-tertiary border border-border-primary text-xs font-mono">{children}</kbd>
);

const Section = ({ id, title, icon: Icon, illustration, children }) => (
  <section id={id} className="scroll-mt-24">
    <div className="bg-bg-secondary rounded-2xl border border-border-secondary overflow-hidden">
      <div className="flex items-center gap-3 px-8 py-5 border-b border-border-secondary">
        <div className="w-8 h-8 rounded-lg bg-accent-soft flex items-center justify-center shrink-0">
          <Icon size={16} className="text-accent" />
        </div>
        <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
      </div>
      <div className={`p-8 ${illustration ? 'grid md:grid-cols-2 gap-8' : ''}`}>
        <div className="space-y-3">{children}</div>
        {illustration && (
          <div className="bg-bg-tertiary rounded-xl p-6 flex items-center justify-center min-h-[180px]">
            {illustration}
          </div>
        )}
      </div>
    </div>
  </section>
);

const Tip = ({ children }) => (
  <div className="flex gap-2 p-3 rounded-lg bg-accent-soft border border-accent/20">
    <span className="text-accent text-xs font-bold shrink-0 mt-0.5">СОВЕТ</span>
    <p className="text-sm text-text-secondary">{children}</p>
  </div>
);

const Step = ({ n, children }) => (
  <div className="flex gap-3">
    <span className="w-6 h-6 rounded-full bg-accent text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{n}</span>
    <p className="text-sm text-text-secondary leading-relaxed">{children}</p>
  </div>
);

const Row = ({ label, children }) => (
  <div className="flex items-start gap-3 py-2 border-b border-border-secondary last:border-0">
    <span className="text-sm font-medium text-text-primary w-36 shrink-0">{label}</span>
    <span className="text-sm text-text-secondary">{children}</span>
  </div>
);

const Help = () => {
  const [activeId, setActiveId] = useState('upload');
  const observerRef = useRef(null);

  useEffect(() => {
    document.title = 'Справка — Transcriber Pro';
    return () => { document.title = 'Transcriber Pro'; };
  }, []);

  useEffect(() => {
    const sections = NAV_ITEMS.map(({ id }) => document.getElementById(id)).filter(Boolean);
    observerRef.current = new IntersectionObserver(
      entries => {
        entries.forEach(entry => { if (entry.isIntersecting) setActiveId(entry.target.id); });
      },
      { rootMargin: '-20% 0px -70% 0px' }
    );
    sections.forEach(s => observerRef.current.observe(s));
    return () => observerRef.current?.disconnect();
  }, []);

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col">
      <Nav />
      <div className="max-w-6xl mx-auto px-4 py-10 flex-1">

        {/* Hero */}
        <div className="mb-10">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-text-tertiary hover:text-text-secondary mb-6 transition-colors">
            <ArrowLeft size={14} /> На главную
          </Link>
          <h1 className="text-4xl font-bold text-text-primary mb-3">Как пользоваться Transcriber Pro</h1>
          <p className="text-text-secondary text-lg max-w-2xl">
            Полный справочник по всем функциям — загрузка, редактирование, управление спикерами, экспорт и всё остальное.
          </p>
        </div>

        <div className="flex gap-8">

          {/* Sidebar */}
          <aside className="hidden lg:block w-56 shrink-0">
            <nav className="sticky top-24 space-y-0.5">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => scrollTo(id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors text-left ${
                    activeId === id
                      ? 'bg-accent-soft text-accent font-medium'
                      : 'text-text-secondary hover:text-text-primary hover:bg-bg-tertiary'
                  }`}
                >
                  <Icon size={14} className="shrink-0" />
                  {label}
                </button>
              ))}
            </nav>
          </aside>

          {/* Content */}
          <div className="flex-1 min-w-0 space-y-6">

            {/* ── Upload ── */}
            <Section id="upload" title="Загрузка и обработка" icon={Upload} illustration={<IllustrationUpload />}>
              <p className="text-sm text-text-secondary">Загрузите аудио- или видеофайл для начала работы. Обработка обычно занимает 1–3 минуты в зависимости от длины файла.</p>
              <div className="space-y-2">
                <Step n="1">Нажмите <strong className="text-text-primary">Загрузить</strong> в панели навигации или перетащите файл в зону загрузки.</Step>
                <Step n="2">Поддерживаемые форматы: <strong className="text-text-primary">MP3, WAV, M4A, MP4, WEBM, OGG</strong>. Максимальный размер файла зависит от вашего тарифа.</Step>
                <Step n="3">Транскрипция начнётся автоматически. После завершения вы будете перенаправлены в редактор.</Step>
              </div>
              <Tip>Для лучших результатов используйте чистую запись с минимальным фоновым шумом. Моно-аудио с частотой 16 кГц и выше даёт наибольшую точность.</Tip>
            </Section>

            {/* ── Playback ── */}
            <Section id="playback" title="Воспроизведение аудио" icon={Play} illustration={<IllustrationPlayback />}>
              <p className="text-sm text-text-secondary">Аудиоплеер синхронизирован с транскрипцией — текущее слово подсвечивается по мере воспроизведения.</p>
              <div className="space-y-2">
                <Step n="1">Нажмите <K>Пробел</K> для воспроизведения или паузы (когда не редактируете текст). Используйте <K>←</K> <K>→</K> для перемотки на ±5 секунд.</Step>
                <Step n="2">Щёлкните по любому слову в транскрипции, чтобы перейти к этому моменту в аудио.</Step>
                <Step n="3">Щёлкните по прогресс-бару для перехода к любой позиции. Измените скорость воспроизведения с помощью селектора (0.5× – 2×).</Step>
              </div>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Громкость"><Volume2 size={12} className="inline mr-1" />Перетащите ползунок громкости справа от плеера для регулировки уровня звука.</Row>
                <Row label="Текущее время">Нажмите на отображение времени (например <span className="font-mono text-xs bg-bg-tertiary px-1 rounded">0:42</span>), чтобы ввести точную метку и перейти к ней.</Row>
                <Row label="Подсветка слова">Активное слово выделяется янтарным цветом и следует за воспроизведением в реальном времени.</Row>
              </div>
            </Section>

            {/* ── Editing ── */}
            <Section id="editing" title="Редактирование слов" icon={Type} illustration={<IllustrationWordEdit />}>
              <p className="text-sm text-text-secondary">Исправляйте ошибки транскрипции прямо в просмотре с помощью быстрого редактирования или полного редактора слов.</p>
              <div className="space-y-2">
                <Step n="1"><strong className="text-text-primary">Двойной щелчок</strong> по любому слову переходит в режим быстрого редактирования — введите исправление и нажмите <K>Enter</K> или кликните в сторону для подтверждения.</Step>
                <Step n="2"><strong className="text-text-primary">Alt+Клик</strong> открывает расширенный редактор слова со всеми элементами управления (см. следующий раздел).</Step>
                <Step n="3">Нажмите <K>Esc</K> для отмены любого редактирования без сохранения изменений.</Step>
              </div>
              <Tip>Включите <strong className="text-text-primary">Дословный режим</strong> (значок глаза на панели), чтобы показать все слова, включая удалённые слова-паразиты.</Tip>
            </Section>

            {/* ── Word Popup ── */}
            <Section id="word-popup" title="Редактор слова (расширенный)" icon={Type}>
              <p className="text-sm text-text-secondary">
                <strong className="text-text-primary">Alt+Клик</strong> по любому слову открывает полный редактор слова с точным контролем над текстом, временем и структурой.
              </p>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Редактировать текст">Изменить текст слова. Нажмите <K>Ctrl+Enter</K> для сохранения.</Row>
                <Row label="Редактировать метки">Настройте точное время начала и конца слова с помощью полей ввода.</Row>
                <Row label="Уверенность">Цветная полоска показывает уверенность движка: зелёный (≥80%), жёлтый (≥50%), красный (&lt;50%). Слова с низкой уверенностью скорее всего содержат ошибки.</Row>
                <Row label="Объединить влево"><K>Ctrl+←</K> — объединяет это слово с предыдущим, комбинируя текст и временной диапазон.</Row>
                <Row label="Объединить вправо"><K>Ctrl+→</K> — объединяет это слово со следующим.</Row>
                <Row label="Разбить слово">Нажмите кнопку <strong className="text-text-primary">Разбить</strong>, чтобы разделить слово в позиции курсора на два отдельных слова.</Row>
                <Row label="Вставить после">Добавляет новое пустое слово сразу после текущего. Заполните текст и метки времени.</Row>
                <Row label="Удалить слово"><K>Ctrl+D</K> — удаляет слово из транскрипции (оно скрыто, не удалено навсегда; восстановите через отмену).</Row>
                <Row label="Разбить абзац">Разбивает текущий абзац в позиции этого слова, создавая два отдельных абзаца.</Row>
                <Row label="Изменить спикера">Используйте выпадающий список спикеров в попапе, чтобы переназначить абзац этого слова другому спикеру.</Row>
              </div>
              <Tip>Все изменения в редакторе слова можно отменить — нажмите Ctrl+Z если допустили ошибку.</Tip>
            </Section>

            {/* ── Table View ── */}
            <Section id="table-view" title="Табличный вид" icon={Table2}>
              <p className="text-sm text-text-secondary">
                Каждый абзац можно развернуть в таблицу, отображающую все слова с точными временными метками. Это наиболее детальный режим редактирования.
              </p>
              <div className="space-y-2">
                <Step n="1">Щёлкните значок развёртывания (⊞) справа в заголовке абзаца, чтобы открыть табличный вид.</Step>
                <Step n="2">Каждая строка показывает одно слово с редактируемым текстом, временем начала и конца. Щёлкните любую ячейку для редактирования.</Step>
                <Step n="3">Выделите строки с помощью чекбоксов (или сфокусировавшись на строке и нажав <K>Пробел</K>), затем используйте кнопки для <strong className="text-text-primary">объединения выбранных</strong>, <strong className="text-text-primary">удаления выбранных</strong> или <strong className="text-text-primary">добавления слова</strong> в конец.</Step>
              </div>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Изменить слово">Щёлкните ячейку слова для редактирования текста. Нажмите <K>Tab</K> для перехода к следующей ячейке слова.</Row>
                <Row label="Редактировать время">Щёлкните ячейку времени для изменения метки начала или конца слова.</Row>
                <Row label="Вставка при наведении">Наведите курсор на границу между двумя строками — появится акцентная линия. Кнопка <strong>+</strong> следует за курсором; нажмите её для вставки пустого слова в эту позицию.</Row>
                <Row label="Удалить строки">Выберите строки и нажмите «Удалить выбранные» или нажмите <K>Delete</K> при выбранных строках.</Row>
                <Row label="Объединить слова">Выберите 2+ строки и нажмите «Объединить выбранные» для слияния в одно слово.</Row>
                <Row label="Неверные метки">Строка, выделенная красным, означает, что время начала слова ≥ времени конца — исправьте для продолжения.</Row>
                <Row label="Клавиатура"><K>Пробел</K> переключает выделение на сфокусированной строке · <K>Delete</K> удаляет выбранные · <K>Esc</K> снимает выделение (или сворачивает если ничего не выбрано) · <K>Ctrl+Z</K>/<K>Ctrl+Shift+Z</K> отмена/повтор</Row>
              </div>
              <Tip>Табличный вид полезен когда нужно исправить временные метки после ручного редактирования или добавить слова, пропущенные движком транскрипции.</Tip>
            </Section>

            {/* ── Speakers ── */}
            <Section id="speakers" title="Управление спикерами" icon={Users} illustration={<IllustrationSpeakers />}>
              <p className="text-sm text-text-secondary">Спикеры определяются автоматически и обозначаются цветом. Переименуйте их и переназначьте абзацы по необходимости.</p>
              <div className="space-y-2">
                <Step n="1"><strong className="text-text-primary">Двойной щелчок</strong> по значку спикера (например <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-violet-500/15 text-violet-500">Спикер А</span>) прямо в транскрипции для переименования.</Step>
                <Step n="2">Используйте <strong className="text-text-primary">панель спикеров</strong> (правая панель) для переименования (кликните в поле имени, нажмите Enter или кликните в сторону) или для объединения двух спикеров в одного.</Step>
                <Step n="3"><strong className="text-text-primary">Правый клик</strong> по любому абзацу открывает контекстное меню, где можно переназначить его другому спикеру или создать нового.</Step>
              </div>
              <Tip>Объединение спикеров полезно, когда один и тот же человек был определён как два разных спикера. Все их абзацы будут объединены под одним именем.</Tip>
            </Section>

            {/* ── Paragraphs ── */}
            <Section id="paragraphs" title="Абзацы" icon={Scissors} illustration={<IllustrationSplit />}>
              <p className="text-sm text-text-secondary">Абзацы представляют реплики спикеров. Разбивайте, объединяйте и редактируйте их по необходимости.</p>
              <div className="space-y-2">
                <Step n="1"><strong className="text-text-primary">Разбить:</strong> Удерживайте <K>Alt</K> и наведите курсор на абзац. Между словами появятся тонкие вертикальные разделители — щёлкните один для разбивки абзаца.</Step>
                <Step n="2"><strong className="text-text-primary">Разбить через редактор слова:</strong> Alt+Клик по слову и используйте кнопку «Разбить абзац» для разбивки в позиции этого слова.</Step>
                <Step n="3"><strong className="text-text-primary">Объединить:</strong> Нажмите кнопку слияния ↑ вверху абзаца для объединения с предыдущим (только одинаковый спикер).</Step>
                <Step n="4"><strong className="text-text-primary">Массовое редактирование:</strong> Нажмите значок редактирования (✏) для открытия текстового редактора всего абзаца — удобно для перефразирования нескольких слов сразу.</Step>
              </div>
              <Tip>Используйте правый клик по абзацу для быстрого переназначения спикера без открытия панели спикеров.</Tip>
            </Section>

            {/* ── Annotations ── */}
            <Section id="annotations" title="Аннотации" icon={StickyNote}>
              <p className="text-sm text-text-secondary">
                Добавляйте произвольные заметки или теги к любому абзацу. Полезно для пометки неразборчивого аудио, ключевых моментов или редакторских заметок.
              </p>
              <div className="space-y-2">
                <Step n="1">Наведите курсор на абзац — в правом верхнем углу появится кнопка аннотации (значок стикера).</Step>
                <Step n="2">Щёлкните её для открытия редактора аннотаций. Введите произвольный текст и/или нажмите готовые теги: <strong className="text-text-primary">не для записи</strong>, <strong className="text-text-primary">фактчек</strong>, <strong className="text-text-primary">неразборчиво</strong>, <strong className="text-text-primary">уточнить</strong>.</Step>
                <Step n="3">Аннотация отображается в виде цветного стикера на абзаце. Щёлкните снова для редактирования или нажмите <strong className="text-text-primary">Удалить</strong> для удаления.</Step>
              </div>
              <Tip>Аннотации сохраняются вместе с транскрипцией, но не отображаются ни в одном формате экспорта — это заметки только для редактора.</Tip>
            </Section>

            {/* ── Search ── */}
            <Section id="search" title="Поиск и замена" icon={Search} illustration={<IllustrationSearch />}>
              <p className="text-sm text-text-secondary">Находите и исправляйте повторяющиеся ошибки по всей транскрипции мгновенно.</p>
              <div className="space-y-2">
                <Step n="1">Нажмите <K>Ctrl+F</K> для открытия поиска. Все совпадения подсвечиваются. Нажмите снова для закрытия (запрос сохраняется).</Step>
                <Step n="2">Навигация с помощью <K>Enter</K> / <K>Shift+Enter</K>, или <K>F3</K> / <K>Shift+F3</K>.</Step>
                <Step n="3">Нажмите <K>Ctrl+H</K> для перехода в режим поиска и замены. Используйте <strong className="text-text-primary">Заменить</strong> для текущего совпадения или <strong className="text-text-primary">Заменить все</strong> для всех вхождений сразу.</Step>
              </div>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="С учётом регистра">Искать слова только с точным совпадением регистра.</Row>
                <Row label="Целое слово">Совпадать только целые слова, не подстроки (например «на» не совпадёт с «начало»).</Row>
                <Row label="Закрыть"><K>Esc</K> или нажатие × скрывает панель. Поисковый запрос сохраняется для быстрого повторного открытия.</Row>
              </div>
            </Section>

            {/* ── Filler Words ── */}
            <Section id="fillers" title="Очистка слов-паразитов" icon={Eraser}>
              <p className="text-sm text-text-secondary">
                Автоматически обнаруживайте и массово удаляйте распространённые слова-паразиты (эм, ну, типа, вот…) из всей транскрипции за один шаг.
              </p>
              <div className="space-y-2">
                <Step n="1">Нажмите <strong className="text-text-primary">значок ластика</strong> (<Eraser size={12} className="inline" />) на панели редактора для открытия модального окна слов-паразитов.</Step>
                <Step n="2">Модальное окно сканирует транскрипцию и показывает все обнаруженные слова-паразиты по типам с количеством.</Step>
                <Step n="3">Включите или отключите отдельные типы. Нажмите <strong className="text-text-primary">Удалить выбранные</strong> для их удаления сразу.</Step>
              </div>
              <Tip>Удалённые слова-паразиты можно восстановить через отмену (Ctrl+Z). Включите дословный режим, чтобы снова увидеть их после удаления.</Tip>
            </Section>

            {/* ── Selection ── */}
            <Section id="selection" title="Выделение слов" icon={MousePointer2}>
              <p className="text-sm text-text-secondary">Выделяйте несколько слов для групповых действий — удаления, копирования или отметки как цитаты.</p>
              <div className="space-y-2">
                <Step n="1"><strong className="text-text-primary">Shift+Клик</strong> по слову для выделения диапазона от якоря до щёлкнутого слова (работает через границы абзацев).</Step>
                <Step n="2"><strong className="text-text-primary">Ctrl+Клик</strong> для переключения отдельных слов без потери остального выделения.</Step>
                <Step n="3">В нижней части экрана появляется плавающая панель с количеством выделенных слов. Кнопки: <strong className="text-text-primary">Отметить как цитату</strong> и <strong className="text-text-primary">Очистить</strong> (снять выделение).</Step>
              </div>
              <Tip>Отмеченные цитаты отображаются на панели экспорта с именем спикера и временной меткой. Вы можете скопировать все цитаты сразу как форматированный блок.</Tip>
            </Section>

            {/* ── Export ── */}
            <Section id="export" title="Экспорт и публикация" icon={Download}>
              <p className="text-sm text-text-secondary">Экспортируйте готовую транскрипцию в нескольких форматах или поделитесь ссылкой только для чтения.</p>
              <div className="space-y-2">
                <Step n="1">Откройте панель <strong className="text-text-primary">Экспорт</strong> справа в редакторе.</Step>
                <Step n="2">Нажмите <strong className="text-text-primary">Копировать текст</strong> для копирования всей транскрипции как обычный текст в буфер обмена — без скачивания файла.</Step>
                <Step n="3">Выберите формат и нажмите кнопку для экспорта файла.</Step>
              </div>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="DOCX">Документ Microsoft Word с метками спикеров и форматированием абзацев.</Row>
                <Row label="TXT">Обычный текст, один абзац в строке с префиксом спикера.</Row>
                <Row label="SRT">Файл субтитров — одно слово или фраза на реплику с временными метками. Для видеосубтитров.</Row>
                <Row label="VTT">Формат субтитров WebVTT, совместимый с HTML5-видеоплеерами.</Row>
                <Row label="JSON">Полные структурированные данные с каждым словом и метками начала/конца. Для разработчиков.</Row>
                <Row label="PDF">Форматированный PDF-документ с метками спикеров.</Row>
                <Row label="Ссылка">Нажмите <strong>Поделиться</strong> в шапке для создания публичной ссылки только для чтения. Просмотр без регистрации.</Row>
                <Row label="Панель цитат">Отмеченные цитаты отображаются под кнопками экспорта. При наведении на цитату появляются: кнопка <strong className="text-text-primary">▶ воспроизвести</strong> (переходит к моменту) и кнопка <strong className="text-text-primary">удалить</strong> (снимает отметку).</Row>
                <Row label="Копировать все цитаты">Нажмите «Копировать все» в заголовке панели цитат для копирования всех цитат как форматированный блок (<code className="text-xs bg-bg-tertiary px-1 rounded">[Спикер, 0:42] "текст"</code>).</Row>
              </div>
            </Section>

            {/* ── Glossary ── */}
            <Section id="glossary" title="Глоссарий" icon={BookOpen}>
              <p className="text-sm text-text-secondary">
                Добавляйте специфические слова, имена или аббревиатуры в глоссарий, чтобы движок транскрипции правильно их обрабатывал.
              </p>
              <div className="space-y-2">
                <Step n="1">Нажмите <strong className="text-text-primary">значок книги</strong> (<BookOpen size={12} className="inline" />) на панели редактора для открытия глоссария.</Step>
                <Step n="2">Добавьте записи: слово или фраза, необязательная фонетическая подсказка и необязательный текст замены.</Step>
                <Step n="3">Глоссарий сохраняется в вашем аккаунте и автоматически применяется к последующим транскрипциям.</Step>
              </div>
              <Tip>Используйте глоссарий для имён собственных, технических терминов или аббревиатур, которые часто транскрибируются неверно (например «API» → «А П И»).</Tip>
            </Section>

            {/* ── Saving ── */}
            <Section id="saving" title="Сохранение" icon={Save}>
              <p className="text-sm text-text-secondary">Изменения отслеживаются несколькими способами — автосохранение в браузере, ручное сохранение на сервере и полная история версий.</p>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Черновик в браузере">Каждое редактирование мгновенно сохраняется как черновик в локальном хранилище браузера. Если закрыть вкладку и снова открыть, несохранённые изменения восстановятся автоматически.</Row>
                <Row label="Автосохранение">После каждого редактирования автоматически планируется сохранение на сервер после короткой задержки (несколько секунд бездействия).</Row>
                <Row label="Кнопка сохранения">Нажмите кнопку <strong>Сохранить</strong> на панели для немедленного сохранения. Кнопка отключена в период ожидания после последнего сохранения.</Row>
                <Row label="Таймер ожидания">Кнопка сохранения показывает обратный отсчёт (например <span className="font-mono text-xs bg-bg-tertiary px-1 rounded">Сохранить (4с)</span>) во время ожидания. После достижения нуля сохранение снова доступно.</Row>
                <Row label="Индикатор сохранения">После успешного сохранения кнопка на короткое время показывает галочку ✓.</Row>
                <Row label="Индикатор изменений">Если есть несохранённые изменения, счётчик истории на панели это отражает. Кнопка сохранения становится активной.</Row>
              </div>
              <Tip>Даже если вы не нажмёте сохранить, черновик в браузере защитит вашу работу. Сохранения на сервере создают записи в панели истории версий.</Tip>
            </Section>

            {/* ── Shortcuts ── */}
            <Section id="shortcuts" title="Горячие клавиши" icon={Keyboard}>
              <ShortcutsTable />
            </Section>

            {/* ── History ── */}
            <Section id="history" title="Отмена и история" icon={History}>
              <p className="text-sm text-text-secondary">Каждое изменение отслеживается. Отменяйте отдельные шаги или возвращайтесь к любой прошлой версии.</p>
              <div className="space-y-2">
                <Step n="1">Нажмите <K>Ctrl+Z</K> для отмены последнего изменения. <K>Ctrl+Shift+Z</K> для повтора.</Step>
                <Step n="2">Нажмите кнопку <strong className="text-text-primary">История</strong> (значок часов) на панели для открытия полной истории версий.</Step>
                <Step n="3">Каждая запись в панели показывает название действия и время. Нажмите любую запись для мгновенного восстановления этой версии.</Step>
              </div>
              <Tip>В панели истории показаны все версии, сохранённые на сервере. Черновики только в браузере (ещё не сохранённые) не перечислены, но защищены локальным черновиком.</Tip>
            </Section>

            {/* ── Tour ── */}
            <Section id="tour" title="Обучающий тур" icon={MapPin}>
              <p className="text-sm text-text-secondary">
                Впервые в редакторе? Встроенный обучающий тур проведёт вас по всем основным функциям шаг за шагом прямо в интерфейсе.
              </p>
              <div className="space-y-2">
                <Step n="1">Тур запускается автоматически при первом посещении редактора. Пройдите 10 шагов, выделяющих каждую функцию.</Step>
                <Step n="2">Для повторного запуска нажмите кнопку <strong className="text-text-primary">Тур</strong> (<MapPin size={12} className="inline" />) на панели редактора.</Step>
                <Step n="3">Используйте <strong className="text-text-primary">Далее / Назад</strong> для перемещения между шагами или <strong className="text-text-primary">Пропустить тур</strong> для выхода в любой момент.</Step>
              </div>
              <Tip>Тур подсвечивает реальные элементы интерфейса — вы можете взаимодействовать с ними, пока тур открыт.</Tip>
            </Section>

            {/* ── Dashboard ── */}
            <Section id="dashboard" title="Панель управления" icon={LayoutDashboard}>
              <p className="text-sm text-text-secondary">Панель управления содержит список всех ваших задач транскрипции. Доступна из навигационной панели после входа.</p>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Карточка задачи">На каждой карточке указано имя файла, дата загрузки, длительность аудио и текущий статус.</Row>
                <Row label="Статусы"><span className="text-success font-medium">Готово</span> — открыть редактор. <span className="text-warning font-medium">Обработка</span> (вращение) — транскрипция в процессе. <span className="text-error font-medium">Ошибка</span> — транскрипция не удалась.</Row>
                <Row label="Открыть">Нажмите <strong className="text-text-primary">Открыть</strong> на завершённой задаче для перехода в редактор.</Row>
                <Row label="Переименовать">Двойной щелчок по имени файла или нажмите на значок карандаша при наведении для переименования задачи.</Row>
                <Row label="Удалить">Нажмите значок корзины на карточке для удаления задачи и аудиофайла. Это действие необратимо.</Row>
                <Row label="Массовое удаление">Отметьте несколько карточек чекбоксами, затем удалите все выбранные сразу.</Row>
                <Row label="Авто-обновление">Карточки со статусом «Обработка» обновляются автоматически — перезагрузка страницы не нужна.</Row>
              </div>
            </Section>

            {/* ── Settings ── */}
            <Section id="settings" title="Настройки аккаунта" icon={Settings}>
              <p className="text-sm text-text-secondary">Откройте <strong className="text-text-primary">Настройки</strong> из навигационной панели для управления аккаунтом, безопасностью и подпиской.</p>
              <div className="rounded-xl border border-border-secondary overflow-hidden">
                <Row label="Профиль">Измените отображаемое имя. Для смены email введите новый адрес — на него будет отправлена ссылка подтверждения.</Row>
                <Row label="Безопасность">Смена пароля (требует текущий пароль). Также содержит кнопку выхода со всех устройств сразу.</Row>
                <Row label="Сессии">Просмотр всех устройств и браузеров, выполнивших вход. Каждая запись показывает тип устройства, IP-адрес и время последней активности. Нажмите <strong className="text-text-primary">Выйти</strong> для отзыва отдельной сессии или <strong className="text-text-primary">Выйти со всех других</strong> для сохранения только текущей сессии.</Row>
                <Row label="Уведомления">Включите или отключите email-уведомления о завершении транскрипции и предупреждения об использовании лимита. Содержит кнопку <strong className="text-text-primary">Экспорт данных</strong> для скачивания JSON-файла со всеми персональными данными (GDPR).</Row>
                <Row label="Подписка">Просмотр текущего тарифа, статуса, даты продления и полосы месячного лимита минут. Переход на платный тариф, портал выставления счетов или отмена подписки (доступ сохраняется до конца оплаченного периода).</Row>
                <Row label="Опасная зона">Безвозвратное удаление аккаунта, всех транскрипций и аудиофайлов. Введите <span className="font-mono font-bold">DELETE</span> для подтверждения. Примечание: при повторной регистрации с тем же email квота бесплатного использования <strong>не</strong> сбрасывается.</Row>
              </div>
            </Section>

          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Help;
