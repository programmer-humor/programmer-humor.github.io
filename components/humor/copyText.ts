// 글자를 클립보드에 넣는다(시안 PH.copy). Clipboard API 가 없거나 거절되면 숨긴 textarea 로 복사한다.
// 어느 쪽이든 끝나면 true(시안처럼 알림을 띄운다)
export const copyText = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 아래 방법으로
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;left:-999px;top:0;opacity:0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
    return true;
  } catch {
    return false;
  }
};
