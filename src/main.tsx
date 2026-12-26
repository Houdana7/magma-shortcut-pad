import { TOUCH_DRAG_JS } from "./utils/touchDrag";
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

new Function(TOUCH_DRAG_JS + "return touchDrag;")()(document);
