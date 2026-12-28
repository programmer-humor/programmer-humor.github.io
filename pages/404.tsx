import { useEffect, useState } from 'react';

import HumorErrorPage from 'components/humor/HumorErrorPage';
import { errorPageLang } from 'lib/utils/humor/lang';
import { HumorLang } from 'model/humor';

// 404.html 은 하나뿐이라 한국어로 만들어 두고, 마운트 뒤 주소를 보고 언어를 맞춘다
const NotFoundPage = () => {
  const [lang, setLang] = useState<HumorLang>('ko');
  useEffect(() => {
    setLang(errorPageLang(window.location.pathname));
  }, []);

  return <HumorErrorPage statusCode={404} lang={lang} />;
};

export default NotFoundPage;
