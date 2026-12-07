// The device's local date chooses the bundled opening; no network or saved setting is needed.
function isChristmasIntro(date = new Date()) {
  return date.getMonth() === 11 && date.getDate() >= 1 && date.getDate() <= 25;
}

function introFilm(date = new Date()) {
  return isChristmasIntro(date) ? 'player-intro-christmas.mp4' : 'player-intro.mp4';
}

module.exports = { isChristmasIntro, introFilm };
