const scope = document.querySelector('#scope');
const unit = document.querySelector('#unit');
const metrics = document.querySelector('#metrics');
const charts = document.querySelector('#charts');
const topics = document.querySelector('#topics');
const topicHeading = document.querySelector('#topic-heading');
const percent = new Intl.NumberFormat('es-CL', {style: 'percent', maximumFractionDigits: 1});
const names = Object.keys(survey.Regional.topics);
let activeTopic = names[0];

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

for (const name of Object.keys(survey)) {
  scope.add(new Option(name === 'Regional' ? 'Todas las comunas' : name, name));
}

for (const name of names) {
  const button = element('button', name);
  button.type = 'button';
  button.addEventListener('click', () => {
    activeTopic = name;
    render();
  });
  topics.append(button);
}

function render() {
  const {total, topics: questions, summary} = survey[scope.value];
  const mainMetrics = [
    ['Formularios', total, 'En el territorio seleccionado'],
    ...(summary ? [
    ['Reportaron escasez hídrica', ...metricValue(summary[0], total)],
    ['Han postulado a fondos públicos', ...metricValue(summary[1], total)],
    ['Alojarían un sistema demostrativo', ...metricValue(summary[2], total)],
    ] : []),
  ];
  metrics.replaceChildren(...mainMetrics.map(([label, value, detail]) => {
    const card = element('article', '', 'metric');
    card.append(element('h2', label), element('strong', value), element('p', detail));
    return card;
  }));
  for (const button of topics.children) {
    button.setAttribute('aria-pressed', String(button.textContent === activeTopic));
  }
  topicHeading.textContent = activeTopic;
  charts.replaceChildren(...(questions
    ? questions[activeTopic].map(renderChart)
    : [element('p', 'El desglose se muestra a partir de cinco formularios por comuna.')]));

}

function metricValue(count, base) {
  return [percent.format(count / base), count + ' de ' + base + ' formularios'];
}

function renderChart(question) {
  const card = element('article', '', 'chart');
  const note = 'Base: ' + question.base + ' de ' + survey[scope.value].total +
    ' formularios' + (question.multi ? ' · Selección múltiple' : '');
  card.append(element('h3', question.title), element('p', note, 'note'));
  if (!question.base) {
    card.append(element('p', 'Sin respuestas para esta comuna.'));
    return card;
  }
  const list = element('ul', '', 'bars');
  for (const [label, count] of question.values) {
    const share = count / question.base;
    const row = element('li', '');
    const caption = element('div', '', 'caption');
    const value = unit.value === 'percent' ? percent.format(share) : count;
    caption.append(element('span', label), element('strong', value));
    const track = element('div', '', 'track');
    track.setAttribute('aria-hidden', 'true');
    const fill = element('div', '', 'fill');
    fill.style.width = (share * 100) + '%';
    track.append(fill);
    row.append(caption, track);
    row.title = count + ' de ' + question.base + ' · ' + percent.format(share);
    list.append(row);
  }
  card.append(list);
  return card;
}

scope.addEventListener('change', render);
unit.addEventListener('change', render);
document.querySelector('#reset').addEventListener('click', () => {
  scope.value = 'Regional';
  unit.value = 'count';
  activeTopic = names[0];
  render();
});
render();
