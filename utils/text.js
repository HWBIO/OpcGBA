function joinMeta(parts) {
  const out = [];
  for (let i = 0; i < parts.length; i++) {
    if (parts[i]) out.push(parts[i]);
  }
  return out.join(' · ');
}

module.exports = {
  joinMeta: joinMeta
};
