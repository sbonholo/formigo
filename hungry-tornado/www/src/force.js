// How strong the tornado is, in the figures real storms are rated with.
//
// REAL: the Enhanced Fujita scale of the US National Weather Service, the wind speeds of its six levels (3-second gusts, in
// miles an hour, worked out by experts from the damage a storm leaves, not measured) and what that damage looks like:
//   https://www.weather.gov/oun/efscale and https://www.weather.gov/spotterguide/tor_basics
// REAL: close to 300 miles an hour is among the fastest wind ever measured in a tornado:
//   https://www.nesdis.noaa.gov/about/k-12-education/severe-weather/the-most-extreme-weather-america
// GAME RULES, not real: ten sizes, how wide the tornado is and how fast it travels, eating whole towers and the ground, the
// lightning, and how long a power-up lasts. Which size reaches which level is chosen so that trees and cars go at EF2,
// houses at EF3, blocks of flats at EF4 and skyscrapers at EF5, as the damage lists say.
export const EF = [
  { from: 65, to: 85, fact: 'A real EF0 breaks branches and peels bits off roofs.' },
  { from: 86, to: 110, fact: 'A real EF1 strips roofs and breaks windows.' },
  { from: 111, to: 135, fact: 'A real EF2 snaps big trees and lifts cars off the ground.' },
  { from: 136, to: 165, fact: 'A real EF3 tears whole floors off strong houses.' },
  { from: 166, to: 200, fact: 'A real EF4 flattens strong houses and throws cars.' },
  { from: 201, to: 300, fact: 'A real EF5 can even bend tall buildings. It is the top of the scale.' },
];
const START = [65, 75, 86, 111, 123, 136, 151, 166, 183, 201, 300]; // wind at the start of each size; the last one is a fully grown tornado
export function wind(size, part) { const i = Math.max(1, Math.min(10, size)) - 1; return Math.round(START[i] + (START[i + 1] - START[i]) * Math.max(0, Math.min(1, part)) * (i < 9 ? 0.98 : 1)); }
export const level = (mph) => (mph > 200 ? 5 : mph > 165 ? 4 : mph > 135 ? 3 : mph > 110 ? 2 : mph > 85 ? 1 : 0);
export const kmh = (mph) => Math.round(mph * 1.609344);
