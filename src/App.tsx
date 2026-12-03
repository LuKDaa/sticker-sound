import { useEffect, useState, type ReactNode } from 'react'
import { useI18n } from './i18n'
import './styles.css'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function Mark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M3 12h2M7 8v8M11 5v14M15 8v8M19 10v4" />
      </svg>
    </span>
  )
}

function Rich({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g)
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('`') && part.endsWith('`')) {
          return <code key={index}>{part.slice(1, -1)}</code>
        }
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={index}>{part.slice(2, -2)}</strong>
        }
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
        if (link) {
          return <a key={index} href={link[2]} target="_blank" rel="noopener noreferrer">{link[1]}</a>
        }
        return <span key={index}>{part}</span>
      })}
    </>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="step">
      <span className="step-num">{n}</span>
      <div>
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
    </li>
  )
}

export default function App() {
  const { lang, setLang, t } = useI18n()
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [version, setVersion] = useState<string | null>(null)

  useEffect(() => {
    const onInstall = (event: Event) => {
      event.preventDefault()
      setInstallEvent(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onInstall)
    return () => window.removeEventListener('beforeinstallprompt', onInstall)
  }, [])

  useEffect(() => {
    void fetch('./version.json')
      .then((response) => response.json())
      .then((data: { version?: string }) => { if (data.version) setVersion(data.version) })
      .catch(() => { /* la web funciona igual sin el número de versión */ })
  }, [])

  const install = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <Mark />
          <div>
            <h1>SoundSticker</h1>
            <p>{t('tagline')}</p>
          </div>
        </div>
        <div className="header-actions">
          <div className="lang-switch" role="group" aria-label={t('langTitle')}>
            <button className={lang === 'es' ? 'on' : ''} onClick={() => setLang('es')}>ES</button>
            <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
          </div>
          {installEvent && (
            <button className="button ghost small" onClick={() => void install()}>{t('installWeb')}</button>
          )}
        </div>
      </header>

      <main>
        <section className="hero card">
          <span className="eyebrow">{t('eyebrow')}</span>
          <h2>{t('heroA')} <em>{t('heroB')}</em></h2>
          <p className="lead">{t('lead')}</p>
          <a className="button primary wide download" href="./soundsticker-extension.zip" download>
            {t('download')}
          </a>
          <p className="hint">{t('hintPlatforms')}</p>
          {version && <p className="version">{t('version')}: <code>v{version}</code></p>}
        </section>

        <section className="card" aria-labelledby="install-title">
          <h2 id="install-title">{t('installTitle')}</h2>
          <ol className="steps">
            <Step n={1} title={t('i1t')}><Rich text={t('i1b')} /></Step>
            <Step n={2} title={t('i2t')}><Rich text={t('i2b')} /></Step>
            <Step n={3} title={t('i3t')}><Rich text={t('i3b')} /></Step>
            <Step n={4} title={t('i4t')}><Rich text={t('i4b')} /></Step>
          </ol>
        </section>

        <section className="card" aria-labelledby="use-title">
          <h2 id="use-title">{t('useTitle')}</h2>
          <ol className="steps">
            <Step n={1} title={t('u1t')}><Rich text={t('u1b')} /></Step>
            <Step n={2} title={t('u2t')}><Rich text={t('u2b')} /></Step>
            <Step n={3} title={t('u3t')}><Rich text={t('u3b')} /></Step>
            <Step n={4} title={t('u4t')}><Rich text={t('u4b')} /></Step>
          </ol>
        </section>

        <section className="card limits" aria-labelledby="limits-title">
          <h2 id="limits-title">{t('limitsTitle')}</h2>
          <ul>
            <li><Rich text={t('l1')} /></li>
            <li><Rich text={t('l2')} /></li>
            <li><Rich text={t('l3')} /></li>
            <li><Rich text={t('l4')} /></li>
            <li><Rich text={t('l5')} /></li>
          </ul>
          <div className="notice">
            <span aria-hidden="true">!</span>
            <p><Rich text={t('notice')} /></p>
          </div>
        </section>

        <details className="faq card">
          <summary>{t('faq')}</summary>
          <h3>{t('faq1q')}</h3><p>{t('faq1a')}</p>
          <h3>{t('faq2q')}</h3><p>{t('faq2a')}</p>
          <h3>{t('faq3q')}</h3><p>{t('faq3a')}</p>
        </details>
      </main>

      <footer>
        <span>{t('footerText')}</span>
        <span>
          <a href="./privacy.html">{t('privacy')}</a> ·{' '}
          <a href="https://github.com/LuKDaa/sticker-sound" target="_blank" rel="noopener noreferrer">{t('github')}</a>
        </span>
      </footer>
    </div>
  )
}
