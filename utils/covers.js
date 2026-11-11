/**
 * Local copies of the original demo photos.
 * Items without their own img use pool[id % pool.length], same as the demo.
 * News records carry an explicit img, in pool order, and do not use that index.
 */
const POOL = [
  '/assets/images/picsum-1015.jpg',
  '/assets/images/picsum-1016.jpg',
  '/assets/images/picsum-1018.jpg',
  '/assets/images/picsum-1019.jpg',
  '/assets/images/picsum-1020.jpg',
  '/assets/images/picsum-1021.jpg',
  '/assets/images/picsum-1022.jpg',
  '/assets/images/picsum-1023.jpg'
];

const BANNER = '/assets/images/banner-home.jpg';

function forId(id) {
  const n = Math.abs(parseInt(id, 10) || 0);
  return POOL[n % POOL.length];
}

module.exports = {
  forId: forId,
  banner: BANNER,
  pool: POOL
};
