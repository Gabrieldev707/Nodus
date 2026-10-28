/* eslint-disable -- Vendored upstream JavaScript; see JOSE_PROVENANCE.md. */
// @ts-nocheck
function table(entries) {
  const out = { __proto__: null };
  for (const alg in entries)
    out[alg] = { ...entries[alg], alg };
  return out;
}
export {
  table
};
