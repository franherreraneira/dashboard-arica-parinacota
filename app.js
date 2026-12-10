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
const overviewContainer = document.querySelector('#overview-layout');
const openGrid = document.querySelector('#qualitative .charts');
const editorToggle = document.querySelector('#editor-toggle');
const editorActions = document.querySelector('#editor-actions');
const editorStatus = document.querySelector('#editor-status');
const publishDialog = document.querySelector('#publish-dialog');
const editionOutput = document.querySelector('#edition-output');
const publishStatus = document.querySelector('#publish-status');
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
let editing = false;
let draggedCard = null;
let dropCue = null;

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

const openFindings = Array.from(document.querySelectorAll('.finding[data-analysis-id]'), card => {
  const title = card.querySelector('h3');
  const body = card.lastElementChild;
  const titleMount = element('div', '');
  const bodyMount = element('div', '', 'open-analysis-body');
  const toolsMount = element('div', '');
  title.before(toolsMount, titleMount);
  body.before(bodyMount);
  titleMount.append(title);
  bodyMount.append(body);
  return {card, id: card.dataset.analysisId, title: title.textContent, body: body.textContent, titleMount, bodyMount, toolsMount};
});

function editableField(key, fallback, label, tag = 'p') {
  const value = editorState.getText(key, fallback);
  if (!editing) return element(tag, value, 'editable-text');
  const field = element('label', label, 'editable-field');
  const input = document.createElement(tag === 'h3' ? 'input' : 'textarea');
  input.maxLength = tag === 'h3' ? 180 : 5000;
  if (tag !== 'h3') input.rows = 5;
  input.value = value;
  input.addEventListener('input', () => editorState.setText(key, input.value));
  field.append(input);
  return field;
}

function readingBlock(key, defaults, className, label) {
  const title = editorState.getText(key + '/title', defaults.title);
  const text = editorState.getText(key + '/text', defaults.text);
  if (!editing && !title.trim() && !text.trim()) return null;
  const block = element('article', '', className);
  if (editing || title.trim()) block.append(editableField(key + '/title', defaults.title, 'Título — ' + label, 'h3'));
  if (editing || text.trim()) block.append(editableField(key + '/text', defaults.text, 'Análisis — ' + label));
  return block;
}

function selectSetting(key, label, options, fallback, onChange) {
  const field = element('label', label, 'editable-field');
  const select = document.createElement('select');
  select.setAttribute('aria-label', label);
  for (const [value, text] of options) select.add(new Option(text, value));
  const selected = editorState.getLayout(key, fallback);
  select.value = options.some(([option]) => option === selected) ? selected : fallback;
  select.addEventListener('change', () => {
    editorState.setLayout(key, select.value);
    onChange();
  });
  field.append(select);
  return field;
}

function orderedFigures(section, defaults) {
  const saved = editorState.getLayout(section + '/order', defaults);
  const valid = Array.isArray(saved) ? saved.filter(title => defaults.includes(title)) : [];
  return [...new Set([...valid, ...defaults])];
}

function applyOrder(section, order, id, label) {
  editorState.setLayout(section + '/order', order);
  render();
  editorStatus.textContent = label + ' quedó en la posición ' + (order.indexOf(id) + 1) + ' de ' + order.length + '.';
}

function moveControls(section, order, index, label, className) {
  const settings = element('div', '', className);
  const id = order[index];
  for (const [step, caption] of [[-1, 'Subir'], [1, 'Bajar']]) {
    const nextIndex = index + step;
    const button = element('button', caption);
    button.type = 'button';
    button.disabled = nextIndex < 0 || nextIndex >= order.length;
    button.dataset.figureMove = JSON.stringify([section, id, step]);
    button.setAttribute('aria-label', caption + ' — ' + label);
    button.addEventListener('click', () => {
      const nextOrder = order.slice();
      [nextOrder[index], nextOrder[nextIndex]] = [nextOrder[nextIndex], nextOrder[index]];
      applyOrder(section, nextOrder, id, label);
      const controls = Array.from(document.querySelectorAll('[data-figure-move]'));
      const target = controls.find(node => node.dataset.figureMove === button.dataset.figureMove && !node.disabled)
        ?? controls.find(node => node.dataset.figureMove === JSON.stringify([section, id, -step]));
      target?.focus();
    });
    settings.append(button);
  }
  return settings;
}

function clearDropCue() {
  if (!dropCue) return;
  dropCue.card.classList.remove('drag-' + dropCue.action);
  dropCue = null;
}

function endCardDrag() {
  clearDropCue();
  draggedCard?.card.classList.remove('drag-source');
  draggedCard = null;
}

function addCardGrip(card, tools, {section, order, id, label, side = 'figure', swap}) {
  const grip = element('button', '', 'drag-grip');
  grip.type = 'button';
  grip.tabIndex = -1;
  grip.draggable = true;
  grip.setAttribute('aria-label', (side === 'analysis' ? 'Arrastrar análisis — ' : 'Arrastrar — ') + label);
  grip.title = 'Arrastrar casilla';
  const icon = element('span', '⠿');
  icon.setAttribute('aria-hidden', 'true');
  grip.append(icon);
  tools.prepend(grip);

  grip.addEventListener('dragstart', event => {
    endCardDrag();
    draggedCard = {card, section, id, label, side};
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', label);
    event.dataTransfer.setDragImage(card, 22, 22);
    card.classList.add('drag-source');
  });
  grip.addEventListener('dragend', endCardDrag);

  function dropAction(event) {
    if (!draggedCard || draggedCard.section !== section || draggedCard.card === card) return null;
    if (draggedCard.id === id) return swap && draggedCard.side !== side ? 'swap' : null;
    const rect = card.getBoundingClientRect();
    return event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
  }

  card.ondragover = event => {
    const action = dropAction(event);
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'move';
    if (dropCue?.card === card && dropCue.action === action) return;
    clearDropCue();
    card.classList.add('drag-' + action);
    dropCue = {card, action};
  };
  card.ondragleave = event => {
    if (dropCue?.card === card && !card.contains(event.relatedTarget)) clearDropCue();
  };
  card.ondrop = event => {
    const action = dropAction(event);
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    const source = draggedCard;
    endCardDrag();
    if (action === 'swap') {
      swap();
      return;
    }
    const nextOrder = order.filter(item => item !== source.id);
    const targetIndex = nextOrder.indexOf(id) + Number(action === 'after');
    nextOrder.splice(targetIndex, 0, source.id);
    if (nextOrder.some((item, index) => item !== order[index])) {
      applyOrder(section, nextOrder, source.id, source.label);
    }
  };
}

function renderOpenFindings() {
  const section = 'open/findings';
  const byId = new Map(openFindings.map(finding => [finding.id, finding]));
  const order = orderedFigures(section, [...byId.keys()]);
  const cards = order.map((id, index) => {
    const finding = byId.get(id);
    const key = 'open/' + id;
    finding.titleMount.replaceChildren(editableField(key + '/title', finding.title, 'Título del hallazgo', 'h3'));
    finding.bodyMount.replaceChildren(editableField(key + '/text', finding.body, 'Análisis de la respuesta abierta'));
    finding.toolsMount.replaceChildren();
    if (editing) {
      const label = editorState.getText(key + '/title', finding.title).trim() || finding.title;
      const tools = moveControls(section, order, index, label, 'drag-toolbar');
      addCardGrip(finding.card, tools, {section, order, id, label});
      finding.toolsMount.append(tools);
    }
    return finding.card;
  });
  openGrid.replaceChildren(...cards);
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
  editorToggle.hidden = editing;
  editorActions.hidden = !editing;
  if (isOverview) renderOverview();
  if (isQuantitative) renderTopic();
  if (isQualitative) renderOpenFindings();
  if (isCross) renderCross();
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
    overviewSummary.hidden = false;
    overviewSummary.replaceChildren(element('h3', 'Alcance de las respuestas'),
      element('p', 'El desglose se muestra a partir de cinco formularios por comuna.'));
    return;
  }
  const section = 'overview';
  const position = section + '/position';
  const placeFigures = () => overviewContainer.classList.toggle('evidence-right',
    editorState.getLayout(position, 'left') === 'right');
  placeFigures();
  const byTitle = new Map(Object.values(questions).flat().map(question => [question.title, question]));
  const defaultTypes = new Map(overviewLayout.map(({title, type}) => [title, type]));
  const order = orderedFigures(section, [...defaultTypes.keys()]);
  overviewCharts.replaceChildren(...order.map((title, index) => {
    const chart = renderChart(byTitle.get(title), defaultTypes.get(title), section, order, index);
    if (editing) addCardGrip(chart, chart.querySelector('.figure-edit'), {section, order, id: title, label: title});
    return chart;
  }));
  const read = overviewInterpretation[scope.value];
  const blocks = [...read, {title: '', text: ''}];
  const readingSection = section + '/' + scope.value + '/readings';
  const readingOrder = orderedFigures(readingSection, blocks.map((_, index) => String(index)));
  const readings = readingOrder.map((id, index) => {
    const slot = Number(id);
    const label = slot < read.length ? 'Resumen ' + (slot + 1) : 'Comentario adicional';
    const reading = readingBlock(section + '/' + scope.value + '/' + id, blocks[slot], 'overview-reading', label);
    if (editing) {
      const tools = moveControls(readingSection, readingOrder, index, label, 'drag-toolbar');
      addCardGrip(reading, tools, {section: readingSection, order: readingOrder, id, label});
      reading.prepend(tools);
    }
    return reading;
  });
  const orientation = editing ? [selectSetting(position, 'Ubicación de las figuras de portada',
    [['left', 'Figuras a la izquierda'], ['right', 'Figuras a la derecha']], 'left', placeFigures)] : [];
  overviewSummary.replaceChildren(...orientation, ...readings.filter(Boolean));
  overviewSummary.hidden = !overviewSummary.childElementCount;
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
  const section = 'topic/' + activeTopic;
  const byTitle = new Map(questions.map(question => [question.title, question]));
  const findings = topicInterpretation[scope.value][activeTopic];
  const layouts = new Map(topicLayouts[activeTopic].map(layout => [layout.title, layout]));
  const order = orderedFigures(section, [...layouts.keys(), ...questions
    .filter(question => !layouts.has(question.title)).map(question => question.title)]);
  const figures = order.map((title, index) => {
    const layout = layouts.get(title);
    const figure = renderChart(byTitle.get(title), layout?.type ?? 'bars', section, order, index);
    const defaults = layout ? findings[layout.finding] : {title: '', text: ''};
    const reading = readingBlock(section + '/' + scope.value + '/' + title, defaults, 'interpretation-card', title);
    if (!reading) return figure;
    const pair = element('div', '', 'topic-pair');
    const position = section + '/position/' + title;
    const initialPosition = index % 2 === 0 ? 'right' : 'left';
    const arrange = () => {
      const figureFirst = editorState.getLayout(position, initialPosition) === 'left';
      pair.replaceChildren(...(figureFirst ? [figure, reading] : [reading, figure]));
    };
    if (editing) {
      const field = selectSetting(position, 'Ubicación — ' + title,
        [['left', 'Figura a la izquierda'], ['right', 'Figura a la derecha']], initialPosition, () => {
          arrange();
          field.querySelector('select').focus();
        });
      const swap = () => {
        const side = editorState.getLayout(position, initialPosition) === 'left' ? 'right' : 'left';
        editorState.setLayout(position, side);
        field.querySelector('select').value = side;
        arrange();
        editorStatus.textContent = title + (side === 'left' ? ' quedó a la izquierda.' : ' quedó a la derecha.');
      };
      const figureTools = figure.querySelector('.figure-edit');
      figureTools.append(field);
      const readingTools = element('div', '', 'drag-toolbar');
      reading.prepend(readingTools);
      const drag = {section, order, id: title, label: title, swap};
      addCardGrip(figure, figureTools, drag);
      addCardGrip(reading, readingTools, {...drag, side: 'analysis'});
    }
    arrange();
    return pair;
  });
  const highlight = topicHighlights[scope.value][activeTopic];
  const highlightKey = section + '/' + scope.value + '/highlight';
  const idea = element('aside', '', 'topic-highlight');
  idea.append(element('h3', 'Idea destacada'), editableField(highlightKey, highlight, 'Texto destacado'));
  idea.hidden = !editing && !editorState.getText(highlightKey, highlight).trim();
  topicStory.replaceChildren(figures[0], idea, figures[1]);
  charts.replaceChildren(...figures.slice(2));
  topicDetails.hidden = figures.length <= 2;
}

function formatPercent(share) {
  return percent.format(share).replace(/\s*%$/, '\u00a0%');
}

function metricValue(count, base) {
  return [formatPercent(count / base), count + ' de ' + base + ' formularios'];
}

function renderChart(question, initialType, section, order, index) {
  const card = element('article', '', 'chart');
  const note = 'Base: ' + question.base + ' de ' + survey[scope.value].total +
    ' formularios' + (question.multi ? ' · Selección múltiple' : '');
  const header = element('div', '', 'chart-header');
  const title = element('div', '');
  title.append(element('h3', question.title), element('p', note, 'note'));
  header.append(title);
  card.append(header);
  if (editing) card.append(moveControls(section, order, index, question.title, 'figure-edit'));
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
  const typeKey = section + '/type/' + question.title;
  const preferred = chartTypes.get(typeKey) ?? editorState.getLayout(typeKey, initialType);
  type.value = Array.from(type.options).some(option => option.value === preferred) ? preferred : initialType;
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
    if (editing) editorState.setLayout(typeKey, type.value);
    else chartTypes.set(typeKey, type.value);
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
  const key = 'cross/' + crossSegment.value + '/' + indicator.id;
  const defaults = crossInterpretation[crossSegment.value]?.[indicator.id] ?? {title: '', text: ''};
  const analysis = readingBlock(key, defaults, 'interpretation-card', indicator.label);
  if (analysis) crossResult.append(analysis);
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
  unit.value = 'percent';
  activeTopic = names[0];
  chartTypes.clear();
  render();
});
function saveEdition() {
  try {
    editorState.save();
    editorStatus.textContent = 'Cambios guardados en este navegador.';
    return true;
  } catch {
    editorStatus.textContent = 'El navegador no pudo guardar los cambios. Puedes copiarlos para publicarlos.';
    return false;
  }
}

editorToggle.addEventListener('click', () => {
  editing = true;
  chartTypes.clear();
  editorStatus.textContent = 'Arrastra una casilla desde sus puntos para moverla. Para intercambiar los lados de una figura y su texto, arrastra una sobre el otro.';
  render();
  document.querySelector('#editor-save').focus();
});

document.querySelector('#editor-save').addEventListener('click', () => {
  if (!saveEdition()) return;
  editing = false;
  render();
  editorToggle.focus();
});

document.querySelector('#editor-cancel').addEventListener('click', () => {
  editorState.discard();
  editing = false;
  editorStatus.textContent = '';
  render();
  editorToggle.focus();
});

document.querySelector('#editor-publish').addEventListener('click', () => {
  saveEdition();
  let edition;
  try {
    edition = editorState.export();
  } catch {
    editorStatus.textContent = 'La edición supera el tamaño permitido. Reduce el texto antes de publicarla.';
    return;
  }
  editionOutput.value = edition;
  publishStatus.textContent = '';
  publishDialog.showModal();
});

document.querySelector('#edition-copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(editionOutput.value);
    publishStatus.textContent = 'Edición copiada.';
  } catch {
    editionOutput.focus();
    editionOutput.select();
    publishStatus.textContent = 'Texto seleccionado para que lo copies.';
  }
});

window.addEventListener('beforeunload', event => {
  if (editorState.isDirty()) {
    event.preventDefault();
    event.returnValue = '';
  }
});

render();
editorState.loadPublished().then(loaded => {
  if (loaded && !editing) render();
});
