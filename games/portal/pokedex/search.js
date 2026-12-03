// Búsqueda de la Pokédex: función pura sobre el array `species` de index.json.

// Minúsculas, sin tildes y sin signos ni espacios: "Mr. Mime" -> "mrmime".
export function normalize(text) {
  return String(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

// `query` admite nombre (varias palabras se combinan con Y) o número (`25`, `025`, `#25`).
// Con solo dígitos, el número exacto va primero y después las coincidencias de nombre.
// Un campo vacío de una interfaz (`''`, `null`, sin definir) no filtra: es "todos".
const isAll = (value) => value === 'all' || value === '' || value == null;

export function searchSpecies(species, { query = '', type = 'all', gen = 'all' } = {}) {
  const allowed = species.filter(
    (s) =>
      (isAll(type) || s.types.includes(type)) && (isAll(gen) || s.gen === Number(gen)),
  );
  const text = String(query).trim();
  if (!text) return allowed;

  const digits = /^#?\s*(\d+)$/.exec(text);
  const number = digits ? Number(digits[1]) : null;
  const words = text.split(/\s+/).map(normalize).filter(Boolean);

  const byName = allowed.filter((s) => {
    const name = normalize(s.name);
    return words.length > 0 && words.every((w) => name.includes(w));
  });
  if (number === null) return byName;
  const exact = allowed.filter((s) => s.n === number);
  return [...exact, ...byName.filter((s) => s.n !== number)];
}
