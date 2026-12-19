export function Brand() {
  return (
    <span className="brand" aria-label="YuMes Play">
      <img
        src={import.meta.env.BASE_URL + 'brand/mark.svg'}
        alt=""
        width="36"
        height="36"
      />
      <span className="brand-wordmark">YuMes <small>Play</small></span>
    </span>
  );
}
