import { addListening, formatListening, loadStatistics, saveStatistics, summarize } from './statistics.js';

const longestGap = 5000;
const emptyText = 'Nothing here yet. Play a station and your favorites will show up.';
const privacyText = 'Saved only in this browser.';

function describeSummary({ since, total }) {
  if (total === 0) return `${emptyText} ${privacyText}`;
  const date = new Date(since).toLocaleDateString('en', { dateStyle: 'long' });
  return `Listening time: ${formatListening(total)} since ${date}. ${privacyText}`;
}

function createSpan(className, text) {
  const span = document.createElement('span');
  span.className = className;
  span.textContent = text;
  return span;
}

const getText = ({ textContent }) => textContent;

function createItem({ name, artist, time }) {
  const item = document.createElement('li');
  item.className = 'ranking-item';
  const heading = createSpan('ranking-name', name);
  if (artist) heading.append(' ', createSpan('ranking-artist', artist));
  item.append(heading, ' ', createSpan('ranking-time', formatListening(time)));
  return item;
}

export function createStatisticsPanel({ stations, button, stationList, panel, summary, rankings, lists }) {
  let lastRecord = Date.now();

  function render() {
    if (panel.hidden) return;
    const result = summarize(loadStatistics(), stations);
    const text = describeSummary(result);
    if (summary.textContent !== text) summary.textContent = text;
    rankings.hidden = result.total === 0;
    for (const [name, list] of Object.entries(lists)) {
      const items = result[name].map(createItem);
      const isSame = items.map(getText).join() === [...list.children].map(getText).join();
      if (!isSame) list.replaceChildren(...items);
    }
  }

  function record(listening) {
    const now = Date.now();
    const milliseconds = Math.min(now - lastRecord, longestGap);
    lastRecord = now;
    if (!listening || milliseconds <= 0) return;
    saveStatistics(addListening(loadStatistics(), { ...listening, milliseconds, now }));
    render();
  }

  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    stationList.hidden = !panel.hidden;
    button.textContent = panel.hidden ? 'Show statistics' : 'Show stations';
    render();
  });

  return { record };
}
