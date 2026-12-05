// 카카오맵 JavaScript SDK (지도 + 장소 검색)
// 키: 빌드 때 PUBLIC_KAKAO_JS_KEY (GitHub 저장소 Variables의 KAKAO_JS_KEY). JavaScript 키는 화면에 드러나는 키라
// 비밀이 아니고, 카카오 개발자 콘솔에 등록한 사이트 도메인에서만 동작함.
// 키가 없거나 불러오지 못하면 null → 지금제주 섬 지도와 등록된 장소 검색만 씀
export function loadKakao(key, timeout = 8000) {
  if (!key || typeof window === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const done = () => {
      const k = window.kakao;
      if (!k?.maps?.load) return resolve(null);
      k.maps.load(() => resolve({ maps: k.maps, places: k.maps.services ? new k.maps.services.Places() : null, ok: k.maps.services?.Status.OK }));
    };
    const s = document.createElement('script');
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false&libraries=services`;
    s.async = true;
    s.onload = done;
    s.onerror = () => resolve(null);
    document.head.appendChild(s);
    setTimeout(() => resolve(null), timeout);
  });
}
