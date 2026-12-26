/** Placeholder mark: a compass in a rounded square. Replace together with public/icon.svg. */
export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={40} height={40} />
      <span className="type-h2 font-bold!" dir="ltr">Dulty</span>
    </span>
  )
}
