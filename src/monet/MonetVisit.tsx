import { useEffect, useState, type ComponentType } from 'react';
import { Modal } from '@/components/ui/Modal';
import { t } from '@/lib/standingLanguage';

type Garden = ComponentType<{ onLeave?: (touched: boolean) => void }>;

export function MonetVisit({ onLeave }: { onLeave: (touched: boolean) => void }) {
  const [scene, setScene] = useState<Garden | 'error' | null>(null);
  useEffect(() => {
    let active = true;
    void import('./MonetGarden').then(
      ({ MonetGarden }) => { if (active) setScene(() => MonetGarden); },
      () => { if (active) setScene('error'); },
    );
    return () => { active = false; };
  }, []);

  if (scene && scene !== 'error') {
    const Garden = scene;
    return <Garden onLeave={onLeave} />;
  }
  return <Modal title={t('吉维尼的睡莲池', 'The Lily Pond at Giverny')} onClose={() => onLeave(false)}>
    <div className="settings-body">
      {scene === 'error' ? <>
        <p role="alert">{t('池塘没能加载。可以刷新游戏后再试。', 'The pond couldn’t load. Refresh the game to try again.')}</p>
        <button type="button" className="button" onClick={() => window.location.reload()}>
          {t('刷新游戏', 'Refresh game')}
        </button>
      </> : <p role="status">{t('正在加载池塘…', 'Loading the pond…')}</p>}
    </div>
  </Modal>;
}
