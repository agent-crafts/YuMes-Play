export function Brand({ ar = false }: { ar?: boolean }) {
  return (
    <span className="brand" aria-label={ar ? "YuMes بلاي" : "YuMes Play"}>
      <img src={import.meta.env.BASE_URL + 'brand/mark.svg'} alt="" width="36" height="36" />
      <span className="brand-wordmark">
        YuMes <small>{ar ? 'بلاي' : 'Play'}</small>
      </span>
    </span>
  );
}
