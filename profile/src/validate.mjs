// Fails early, with a message that names the field, instead of rendering a half-empty card.
export function validateProfile(p) {
  for (const k of ["name", "handle", "headline", "tagline", "location", "email", "website"])
    if (!p[k] || typeof p[k] !== "string") throw new Error(`data/profile.json: "${k}" is required`);
  if (!Array.isArray(p.socials) || !p.socials.length) throw new Error('data/profile.json: "socials" is required');
  for (const s of p.socials)
    if (!s.label || !s.icon || !s.url || !s.handle) throw new Error(`data/profile.json: incomplete social ${JSON.stringify(s)}`);
  if (!p.stack || !Object.keys(p.stack).length) throw new Error('data/profile.json: "stack" is required');
  for (const [group, ids] of Object.entries(p.stack))
    if (!Array.isArray(ids) || !ids.length) throw new Error(`data/profile.json: stack group "${group}" is empty`);
  if (p.nameJa != null && typeof p.nameJa !== "string") throw new Error('data/profile.json: "nameJa" must be text');
  if (p.status != null && typeof p.status !== "string") throw new Error('data/profile.json: "status" must be text');
  if (p.focus != null && (!Array.isArray(p.focus) || p.focus.some((f) => typeof f !== "string" || !f)))
    throw new Error('data/profile.json: "focus" must be a list of words');
  p.focus = p.focus ?? [];
  p.languages = { exclude: [], limit: 6, ...p.languages };
  return p;
}
