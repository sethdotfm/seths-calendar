// [date, picture, quote, source, question for the back]
const DAYS = [
  ['2027-01-18', 'reeded', 'The struggle itself toward the heights is enough to fill a man’s heart. One must imagine Sisyphus happy.', 'Albert Camus, The Myth of Sisyphus. Translated by Justin O’Brien', 'What are you pushing uphill, and would you miss it?'],
  ['2027-02-06', 'blackHole', 'Clay is fashioned into vessels; but it is on their empty hollowness, that their use depends.', 'Tao Te Ching, 11. Translated by James Legge', 'What could you take out of your life to make it more useful?'],
  ['2027-03-14', 'gates', 'It is not that we have a short space of time, but that we waste much of it.', 'Seneca, On the Shortness of Life. Translated by John W. Basore', 'Where did today’s missing hour go?'],
  ['2027-04-22', 'delta', 'All the rivers run into the sea; yet the sea is not full.', 'Ecclesiastes 1:7', 'What do you keep pouring yourself into?'],
  ['2027-05-05', 'spiral', 'The way up and the way down is one and the same.', 'Heraclitus, fragment 60. Translated by John Burnet', 'What setback turned out to be the way forward?'],
  ['2027-05-31', 'ring', 'It is not thy duty to complete the work, but neither art thou free to desist from it.', 'Pirke Avot 2:21. Translated by Joseph I. Gorfinkle', 'What can you carry on without needing to finish it?'],
  ['2027-06-02', 'ripples', '… from the moment that he is thrown into this world he is responsible for everything he does.', 'Jean-Paul Sartre, Existentialism Is a Humanism. Translated by Philip Mairet', 'What did you choose today that you usually call having no choice?'],
  ['2027-06-21', 'hours', 'The day is short, the task is great.', 'Pirke Avot 2:20. Translated by Joseph I. Gorfinkle', 'What did you do with the longest day?'],
  ['2027-07-04', 'slitScan', '… he lives eternally who lives in the present.', 'Ludwig Wittgenstein, Tractatus, 6.4311. Translated by C. K. Ogden', 'When were you completely here today?'],
  ['2027-07-21', 'giantSun', 'You cannot step twice into the same rivers; for fresh waters are ever flowing in upon you.', 'Heraclitus, fragment 12. Translated by John Burnet', 'What was different about today from every other Wednesday?'],
  ['2027-08-02', 'eclipse', 'But all things excellent are as difficult as they are rare.', 'Spinoza, Ethics. Translated by R. H. M. Elwes', 'What is worth how hard it is?'],
  ['2027-09-30', 'fold', 'Life must be understood backwards. But … it must be lived forwards.', 'Søren Kierkegaard, Journals, 1843. Abridged', 'What do you only understand now, looking back?'],
  ['2027-10-11', 'lens', 'Know thyself.', 'Inscribed on the Temple of Apollo at Delphi', 'What did you learn about yourself today?'],
  ['2027-11-07', 'melt', 'Men are disturbed not by the things which happen, but by the opinions about the things.', 'Epictetus, Encheiridion, 5. Translated by George Long', 'What bothered you today, and what did you add to it?'],
  ['2027-11-26', 'knot', 'Man is nothing else but that which he makes of himself.', 'Jean-Paul Sartre, Existentialism Is a Humanism. Translated by Philip Mairet', 'What did you make of yourself today?'],
  ['2027-12-25', 'crystal', 'If a man knows the wherefore of his existence, then the manner of it can take care of itself.', 'Friedrich Nietzsche, Twilight of the Idols. Translated by A. M. Ludovici', 'What was today for?']
];
