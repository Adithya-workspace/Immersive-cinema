import type { Movie } from '../types';

/* All films, people and ratings below are invented sample content. */
export const MOVIES: Movie[] = [
  {
    id: 'the-last-meridian', title: 'The Last Meridian', tagline: 'Noon is the only safe hour.',
    storyline: 'A cartographer who maps the edge of the habitable world discovers that the line separating day from permanent night has started to move. With one survey crew and a failing solar rig, she has nine days to find out why.',
    genres: ['Sci-Fi', 'Adventure'], runtime: 142, releaseDate: '2026-11-27', status: 'now', trending: true, featured: true,
    languages: ['English', 'Hindi', 'Telugu'], formats: ['2D', '3D', 'Grand 4K'], certificate: 'UA 13+', score: 8.6,
    director: 'Mira Okafor', cast: [{ name: 'Anika Rao', role: 'Sela' }, { name: 'Tomas Vell', role: 'Brandt' }, { name: 'Imani Cole', role: 'Juno' }],
    art: { kind: 'eclipse', colors: ['#0d1b2a', '#e0782f', '#ffd9a0'] },
  },
  {
    id: 'salt-and-thunder', title: 'Salt & Thunder', tagline: 'The desert keeps its own ledger.',
    storyline: 'Two estranged siblings smuggle water across a salt flat during the first storm in eleven years, chased by the cartel that owns every well.',
    genres: ['Action', 'Thriller'], runtime: 128, releaseDate: '2026-12-04', status: 'now', trending: true, featured: true,
    languages: ['Hindi', 'Tamil', 'Telugu'], formats: ['2D', 'Grand 4K'], certificate: 'UA 16+', score: 8.1,
    director: 'Kabir Menon', cast: [{ name: 'Ravi Sethi', role: 'Arjun' }, { name: 'Leela Nair', role: 'Tara' }, { name: 'Omar Haddad', role: 'The Broker' }],
    art: { kind: 'dunes', colors: ['#2b0f0a', '#c2441d', '#f6c26b'] },
  },
  {
    id: 'neon-monsoon', title: 'Neon Monsoon', tagline: 'Every raindrop is listening.',
    storyline: 'A night-shift courier realises the city\'s flood sensors are recording conversations — and that one of them holds her missing brother\'s voice.',
    genres: ['Thriller', 'Drama'], runtime: 117, releaseDate: '2026-11-13', status: 'now', trending: false, featured: true,
    languages: ['Telugu', 'Tamil', 'English'], formats: ['2D'], certificate: 'UA 16+', score: 7.8,
    director: 'Sana Iqbal', cast: [{ name: 'Devi Prakash', role: 'Nila' }, { name: 'Arun Das', role: 'Inspector Varma' }],
    art: { kind: 'rain', colors: ['#0a0f24', '#7a2cbf', '#35e0d0'] },
  },
  {
    id: 'paper-tigers-club', title: 'The Paper Tigers Club', tagline: 'Small roars count.',
    storyline: 'Four children and a retired puppet maker stage one last show to save the neighbourhood library.',
    genres: ['Family', 'Animation'], runtime: 98, releaseDate: '2026-11-20', status: 'now', trending: false, featured: false,
    languages: ['English', 'Hindi'], formats: ['2D', '3D'], certificate: 'U', score: 8.3,
    director: 'Noor Fernandes', cast: [{ name: 'Priya Kurian', role: 'Momo (voice)' }, { name: 'Hal Brennan', role: 'Mr. Alder (voice)' }],
    art: { kind: 'forest', colors: ['#0f2a1f', '#e9a23b', '#fbe7b5'] },
  },
  {
    id: 'glass-summit', title: 'Glass Summit', tagline: 'The mountain remembers the lie.',
    storyline: 'Twenty years after a celebrated ascent, the only surviving porter returns to the peak with a journalist and a different version of events.',
    genres: ['Drama', 'Adventure'], runtime: 134, releaseDate: '2026-12-11', status: 'now', trending: true, featured: false,
    languages: ['English', 'Hindi'], formats: ['2D', 'Grand 4K'], certificate: 'UA 13+', score: 8.9,
    director: 'Elias Strand', cast: [{ name: 'Pemba Lhamo', role: 'Dorje' }, { name: 'Clara Weiss', role: 'Hanne' }],
    art: { kind: 'peaks', colors: ['#111d33', '#6f9fc8', '#f2efe9'] },
  },
  {
    id: 'orbit-of-us', title: 'Orbit of Us', tagline: 'Ninety minutes per sunrise.',
    storyline: 'Two astronauts on rotating shifts fall in love through the notes they leave for each other aboard an ageing station.',
    genres: ['Romance', 'Sci-Fi'], runtime: 111, releaseDate: '2027-01-15', status: 'upcoming', trending: true, featured: true,
    languages: ['English', 'Tamil'], formats: ['2D', '3D'], certificate: 'UA 13+', score: null,
    director: 'Yuna Park', cast: [{ name: 'Theo Marsh', role: 'Eli' }, { name: 'Ishita Bose', role: 'Maren' }],
    art: { kind: 'orbit', colors: ['#05060f', '#2f5bd3', '#ffb3a7'] },
  },
  {
    id: 'harbour-lights', title: 'Harbour Lights', tagline: 'Home is a signal.',
    storyline: 'A lighthouse keeper\'s daughter comes back to a fishing town that has stopped looking out to sea.',
    genres: ['Drama'], runtime: 106, releaseDate: '2027-02-05', status: 'upcoming', trending: false, featured: false,
    languages: ['Telugu', 'Hindi'], formats: ['2D'], certificate: 'U', score: null,
    director: 'Farah Qureshi', cast: [{ name: 'Meghana Iyer', role: 'Asha' }, { name: 'Joseph Mathew', role: 'Varkey' }],
    art: { kind: 'waves', colors: ['#06202b', '#127c80', '#ffe2a8'] },
  },
  {
    id: 'vanta-district', title: 'Vanta District', tagline: 'No light gets out.',
    storyline: 'An architect is hired to redesign a neighbourhood that does not appear on any map after dusk.',
    genres: ['Mystery', 'Thriller'], runtime: 123, releaseDate: '2027-03-19', status: 'upcoming', trending: false, featured: false,
    languages: ['English'], formats: ['2D', 'Grand 4K'], certificate: 'A', score: null,
    director: 'Luka Petrov', cast: [{ name: 'Sofia Alvarez', role: 'Inez' }, { name: 'Kwame Boateng', role: 'Ade' }],
    art: { kind: 'city', colors: ['#0c0c12', '#b3263e', '#f4d35e'] },
  },
];

export const getMovie = (id: string | undefined) => MOVIES.find((m) => m.id === id);
