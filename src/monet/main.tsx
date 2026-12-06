import { createRoot } from 'react-dom/client';
import { english } from '@/lib/standingLanguage';
import { MonetGarden } from './MonetGarden';

if (!english) {
  document.documentElement.lang = 'zh-CN';
  document.title = '吉维尼的睡莲池 · 余光';
}

createRoot(document.getElementById('root')!).render(<MonetGarden />);
