const COVERS = [
  '/assets/placeholders/p1.jpg',
  '/assets/placeholders/p2.jpg',
  '/assets/placeholders/p3.jpg',
  '/assets/placeholders/p4.jpg',
  '/assets/placeholders/p5.jpg',
  '/assets/placeholders/p6.jpg',
  '/assets/placeholders/p7.jpg',
  '/assets/placeholders/p8.jpg'
];

function forId(id) {
  const n = Math.abs(parseInt(id, 10) || 0);
  return COVERS[n % COVERS.length];
}

module.exports = {
  forId: forId
};
