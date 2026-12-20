import { ArrowDownToLine, Maximize, Smartphone, WifiOff } from 'lucide-react';
import { Modal } from './Modal';

export function InstallSuggestionModal({ ar, onInstall, onDismiss }: {
  ar: boolean; onInstall: () => void; onDismiss: () => void;
}) {
  const benefits = [
    { icon: Smartphone, text: ar ? 'افتح ألعابك من الشاشة الرئيسية' : 'Open your games from your home screen' },
    { icon: Maximize, text: ar ? 'العب بملء الشاشة' : 'Enjoy full-screen gameplay' },
    { icon: WifiOff, text: ar ? 'العب الألعاب المحفوظة بدون إنترنت' : 'Play cached games offline' },
  ];
  return (
    <Modal title={ar ? 'ثبّت YuMes Play' : 'Install YuMes Play'}
      closeLabel={ar ? 'إغلاق' : 'Close'} onClose={onDismiss}>
      <div className="install-suggestion">
        <div className="install-suggestion-icon" aria-hidden="true"><ArrowDownToLine size={28} /></div>
        <p>{ar ? 'أضف YuMes Play إلى جهازك للوصول السريع إلى ألعابك في أي وقت.' : 'Add YuMes Play to your device for quick access to your games anytime.'}</p>
        <ul className="install-benefits">
          {benefits.map(({ icon: Icon, text }) => (
            <li key={text}><Icon size={20} aria-hidden="true" /><span>{text}</span></li>
          ))}
        </ul>
        <div className="install-actions">
          <button type="button" className="primary-button" onClick={onInstall}>{ar ? 'تثبيت التطبيق' : 'Install app'}</button>
          <button type="button" className="text-button" onClick={onDismiss}>{ar ? 'ليس الآن' : 'Not now'}</button>
        </div>
      </div>
    </Modal>
  );
}
