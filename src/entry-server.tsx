/** Used only at build time, to write the finished HTML into dist/index.html. */
import { renderToString } from 'react-dom/server';
import App from './App';

export { BATCHES, SITE, SUNDAY } from './config/site';
export { QA } from './sections/Faq';
export const render = () => renderToString(<App />);
