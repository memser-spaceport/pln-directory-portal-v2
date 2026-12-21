/**
 * The three made-up people in the announcement's picture. The designer still has to confirm the photos: to swap one,
 * replace its file in `public/images/jobs/candidates-announcement/` (square, 96px, shown at 32px).
 */
const PHOTOS = '/images/jobs/candidates-announcement';

export const PREVIEW_PEOPLE = [
  {
    name: 'Lena Hoffmann',
    title: 'Senior Backend Engineer',
    location: 'Berlin, Germany',
    photo: `${PHOTOS}/lena-hoffmann.jpg`,
  },
  {
    name: 'Arjun Mehta',
    title: 'Smart Contract Engineer',
    location: 'Bengaluru, India',
    photo: `${PHOTOS}/arjun-mehta.jpg`,
  },
  {
    name: 'María González',
    title: 'Product Designer',
    location: 'Barcelona, Spain',
    photo: `${PHOTOS}/maria-gonzalez.jpg`,
  },
];
