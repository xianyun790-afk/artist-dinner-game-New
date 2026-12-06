import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ValleyFilm } from '@/components/ValleyFilm';
import './styles.css';

if (new URLSearchParams(window.location.search).get('lang') === 'zh') {
  document.documentElement.lang = 'zh-CN';
  document.title = '欧姬芙的世界 · 余光';
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ValleyFilm />
  </StrictMode>,
);
