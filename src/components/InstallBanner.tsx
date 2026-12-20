import { ArrowDownToLine, X } from 'lucide-react';

export function InstallBanner({ ar, onInstall, onDismiss }: {
  ar: boolean; onInstall: () => void; onDismiss: () => void;
}) {
  return (
    <aside className="install-banner" aria-label={ar ? 'تثبيت التطبيق' : 'Install app'} dir={ar ? 'rtl' : 'ltr'}>
      <ArrowDownToLine className="install-banner-icon" size={24} aria-hidden="true" />
      <div className="install-banner-copy">
        <strong>{ar ? 'ثبّت YuMes Play' : 'Install YuMes Play'}</strong>
        <span>{ar ? 'افتح ألعابك مباشرة من شاشتك الرئيسية.' : 'Open your games from your home screen.'}</span>
      </div>
      <button type="button" className="primary-button install-banner-action" onClick={onInstall}>
        {ar ? 'تثبيت' : 'Install'}
      </button>
      <button type="button" className="install-banner-close" onClick={onDismiss}
        aria-label={ar ? 'إخفاء اقتراح التثبيت' : 'Dismiss install suggestion'}>
        <X size={18} />
      </button>
    </aside>
  );
}
