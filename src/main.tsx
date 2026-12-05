import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/gamja-flower/400.css';
import '@fontsource/gowun-dodum/400.css';
import '@fontsource/jua/400.css';
import '@fontsource/nanum-pen-script/400.css';
import '@fontsource/poor-story/400.css';
import './styles/global.css';
import './styles/diary.css';
import App from './App';

/** 큰 화면에서 390×844 설계 화면을 창에 꽉 차게 확대/축소 (비율 고정) */
const fitToWindow = () => {
  const scale = Math.min(window.innerWidth / 390, window.innerHeight / 844);
  document.documentElement.style.setProperty('--app-scale', String(scale));
};
fitToWindow();
window.addEventListener('resize', fitToWindow);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
