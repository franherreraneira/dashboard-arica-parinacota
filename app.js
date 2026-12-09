const scope = document.querySelector('#scope');
const unit = document.querySelector('#unit');
const metrics = document.querySelector('#metrics');
const charts = document.querySelector('#charts');
const topics = document.querySelector('#topics');
const topicHeading = document.querySelector('#topic-heading');
const topicStory = document.querySelector('#topic-story');
const topicDetails = document.querySelector('#topic-details');
const overviewCharts = document.querySelector('#overview-charts');
const overviewSummary = document.querySelector('#overview-summary');
const percent = new Intl.NumberFormat('es-CL', {style: 'percent', maximumFractionDigits: 1});
const overviewTab = 'Resumen general';
const qualitativeTab = 'Respuestas abiertas';
const crossTab = 'Cruces de variables';
const names = [overviewTab, ...Object.keys(survey.Regional.topics), qualitativeTab, crossTab];
const crossSegment = document.querySelector('#cross-segment');
const crossIndicator = document.querySelector('#cross-indicator');
const crossResult = document.querySelector('#cross-result');
const chartTypes = new Map();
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
  const isOverview = activeTopic === overviewTab;
  const isQualitative = activeTopic === qualitativeTab;
  const isCross = activeTopic === crossTab;
  const isQuantitative = !isOverview && !isQualitative && !isCross;
  document.querySelector('#overview').hidden = !isOverview;
  document.querySelector('#qualitative').hidden = !isQualitative;
  document.querySelector('#cross').hidden = !isCross;
  document.querySelector('#quantitative').hidden = !isQuantitative;
  document.querySelector('.controls').hidden = !(isOverview || isQuantitative);
  for (const button of topics.children) {
    button.setAttribute('aria-pressed', String(button.textContent === activeTopic));
  }
  if (isOverview) renderOverview();
  if (isQuantitative) renderTopic();
}

function renderOverview() {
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
    card.append(element('h3', label), element('strong', value), element('p', detail));
    return card;
  }));
  if (!questions) {
    overviewCharts.replaceChildren();
    overviewSummary.replaceChildren(element('h3', 'Alcance de las respuestas'),
      element('p', 'El desglose se muestra a partir de cinco formularios por comuna.'));
    return;
  }
  const byTitle = new Map(Object.values(questions).flat().map(question => [question.title, question]));
  overviewCharts.replaceChildren(...overviewLayout.map(({title, type}) => renderChart(byTitle.get(title), type)));
  overviewSummary.replaceChildren(...overviewInterpretation[scope.value].map(({title, text}) => {
    const section = element('section', '', 'overview-reading');
    section.append(element('h3', title), element('p', text));
    return section;
  }));
}

function renderTopic() {
  const questions = survey[scope.value].topics?.[activeTopic];
  topicHeading.textContent = activeTopic;
  topicDetails.hidden = true;
  if (!questions) {
    topicStory.replaceChildren(element('p', 'El desglose se muestra a partir de cinco formularios por comuna.'));
    charts.replaceChildren();
    return;
  }
  const byTitle = new Map(questions.map(question => [question.title, question]));
  const findings = topicInterpretation[scope.value][activeTopic];
  const pairs = topicLayouts[activeTopic].map(({title, type, finding}, index) => {
    const pair = element('div', '', 'topic-pair');
    const reading = element('article', '', 'interpretation-card');
    reading.append(element('h3', findings[finding].title), element('p', findings[finding].text));
    const chart = renderChart(byTitle.get(title), type);
    pair.append(...(index === 0 ? [reading, chart] : [chart, reading]));
    return pair;
  });
  const idea = element('aside', '', 'topic-highlight');
  idea.append(element('h3', 'Idea destacada'), element('p', topicHighlights[scope.value][activeTopic]));
  topicStory.replaceChildren(pairs[0], idea, pairs[1]);
  const pairedTitles = new Set(topicLayouts[activeTopic].map(({title}) => title));
  const remaining = questions.filter(question => !pairedTitles.has(question.title));
  topicDetails.hidden = !remaining.length;
  charts.replaceChildren(...remaining.map(question => renderChart(question)));
}

function formatPercent(share) {
  return percent.format(share).replace(/\s*%$/, '\u00a0%');
}

function metricValue(count, base) {
  return [formatPercent(count / base), count + ' de ' + base + ' formularios'];
}

function renderChart(question, initialType = 'bars') {
  const card = element('article', '', 'chart');
  const note = 'Base: ' + question.base + ' de ' + survey[scope.value].total +
    ' formularios' + (question.multi ? ' · Selección múltiple' : '');
  const header = element('div', '', 'chart-header');
  const title = element('div', '');
  title.append(element('h3', question.title), element('p', note, 'note'));
  header.append(title);
  card.append(header);
  if (!question.base) {
    card.append(element('p', 'Sin respuestas para esta comuna.'));
    return card;
  }
  const controls = element('div', '', 'chart-controls');
  const type = element('select', '');
  type.setAttribute('aria-label', 'Tipo de gráfico: ' + question.title);
  type.add(new Option('Barras', 'bars'));
  type.add(new Option('Columnas', 'columns'));
  if (!question.multi) {
    type.add(new Option('Circular', 'pie'));
    type.add(new Option('Anillo', 'donut'));
  }
  type.value = chartTypes.get(question.title) ?? initialType;
  const download = element('button', 'Descargar PNG');
  download.type = 'button';
  download.setAttribute('aria-label', 'Descargar PNG: ' + question.title);
  const status = element('p', '', 'note');
  status.setAttribute('role', 'status');
  controls.append(type, download);
  header.append(controls);
  const canvas = element('canvas', '', 'chart-canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const values = question.values.map(([label, count]) => {
    const share = count / question.base;
    const ratio = formatPercent(share);
    const responses = count === 1 ? '1 respuesta' : count + ' respuestas';
    const percentageFirst = unit.value === 'percent';
    return {
      label,
      share,
      ratio,
      primary: percentageFirst ? ratio : responses,
      secondary: percentageFirst ? responses : ratio,
    };
  });
  const list = element('ul', '', 'screen-reader');
  for (const {label, primary, secondary} of values) {
    list.append(element('li', label + ': ' + primary + ', ' + secondary));
  }
  const territory = scope.value === 'Regional' ? 'Todas las comunas' : scope.value;
  const context = territory + ' · ' + (unit.value === 'percent' ? 'Porcentaje y recuento' : 'Recuento y porcentaje');
  const redraw = () => drawChart(canvas, type.value, values);
  type.addEventListener('change', () => {
    chartTypes.set(question.title, type.value);
    redraw();
  });
  download.addEventListener('click', () => {
    const exportCanvas = document.createElement('canvas');
    const filename = [question.title, territory, type.value].join('-')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-') + '.png';
    drawChart(exportCanvas, type.value, values, [question.title, context, note]);
    exportCanvas.toBlob(blob => {
      if (!blob) {
        status.textContent = 'No se pudo generar el PNG. Intenta nuevamente.';
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      status.textContent = '';
    }, 'image/png');
  });
  card.append(status, canvas, list);
  redraw();
  return card;
}

function renderCross() {
  const indicator = crossData.indicators.find(({id}) => id === crossIndicator.value);
  const rows = crossData.tables[crossSegment.value][indicator.id];
  const heading = element('h3', indicator.label);
  const list = element('ul', '', 'cross-groups');
  for (const {label, base, count} of rows) {
    const row = element('li', '', 'cross-group');
    const share = count / base;
    const track = element('div', '', 'cross-track');
    const fill = element('div', '', 'cross-fill');
    track.setAttribute('aria-hidden', 'true');
    fill.style.width = (share * 100) + '%';
    track.append(fill);
    const value = element('div', '', 'cross-value');
    value.append(element('strong', formatPercent(share)), element('span', count + ' de ' + base + ' respuestas'));
    row.append(element('strong', label), value, track);
    list.append(row);
  }
  crossResult.replaceChildren(heading, element('p', indicator.detail, 'note'), list);
}

function updateCrossIndicators() {
  const previous = crossIndicator.value;
  const available = crossData.tables[crossSegment.value];
  crossIndicator.replaceChildren(...crossData.indicators
    .filter(({id}) => Object.hasOwn(available, id))
    .map(({id, label}) => new Option(label, id)));
  if (Object.hasOwn(available, previous)) crossIndicator.value = previous;
  renderCross();
}

for (const {id, label} of crossData.segments) crossSegment.add(new Option(label, id));
crossSegment.addEventListener('change', updateCrossIndicators);
crossIndicator.addEventListener('change', renderCross);
updateCrossIndicators();

scope.addEventListener('change', render);
unit.addEventListener('change', render);
document.querySelector('#reset').addEventListener('click', () => {
  scope.value = 'Regional';
  unit.value = 'count';
  activeTopic = names[0];
  chartTypes.clear();
  render();
});
render();
