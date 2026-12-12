import { createRoot } from 'react-dom/client';
import App from './App';
import { loadState } from './data/store';

void loadState().then(() => createRoot(document.getElementById('root')!).render(<App />));
