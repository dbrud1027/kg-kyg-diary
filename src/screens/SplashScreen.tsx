/** 첫 진입 로딩 화면 — 세 친구가 모여 있는 그림 + 앱 이름 */
export function SplashScreen({ leaving }: { leaving?: boolean }) {
  return (
    <div className={`splash ${leaving ? 'leaving' : ''}`} aria-label="나의 토벌 일기">
      <img className="splash-art" src="/images/hero.png" alt="" />
      <h1 className="splash-title">나의 토벌 일기</h1>
      <span className="splash-dots" aria-hidden>
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}
