import type { AppProps } from 'next/app';

import { WindowProvider } from 'context/window';
import 'styles/globals.scss';

const App = ({ Component, pageProps }: AppProps) => (
  <WindowProvider>
    <Component {...pageProps} />
  </WindowProvider>
);

export default App;
