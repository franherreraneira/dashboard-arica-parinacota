const chartColors = ['#702161', '#ad4f0d', '#35636d', '#8a5e12', '#57558b', '#9a415d',
  '#4e693a', '#88563d', '#4b5681', '#28736a', '#a64232', '#735479'];

function wrapChartText(ctx, text, width) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawChart(canvas, type, values, heading = []) {
  const width = 520;
  const margin = 14;
  const scale = 3;
  const ctx = canvas.getContext('2d');
  const horizontal = type === 'bars';
  const columns = type === 'columns';
  const pie = type === 'pie';
  const palette = index => chartColors[index % chartColors.length];
  const labelX = margin + (horizontal ? 0 : columns ? 48 : 23);
  const valueFont = 'bold 17px system-ui';
  const detailFont = '15px system-ui';

  const title = heading.length ? heading[0] : '';
  ctx.font = 'bold 22px system-ui';
  const titleLines = title ? wrapChartText(ctx, title, width - margin * 2) : [];
  ctx.font = valueFont;
  const primaryWidth = Math.max(0, ...values.map(({primary}) => ctx.measureText(primary).width));
  ctx.font = detailFont;
  const secondaryWidth = Math.max(0, ...values.map(({secondary}) => ctx.measureText(secondary).width));
  const labelWidth = width - margin - labelX - Math.max(primaryWidth, secondaryWidth) - 16;
  ctx.font = '16px system-ui';
  const rows = values.map(({label}) => {
    const lines = wrapChartText(ctx, label, labelWidth);
    return {lines, height: Math.max(40, lines.length * 20)};
  });
  const headerHeight = titleLines.length ? titleLines.length * 27 + 72 : 0;
  const plotHeight = horizontal ? 0 : pie ? 272 : 194;
  const rowGap = horizontal ? 19 : 8;
  const rowHeight = rows.reduce((total, row) => total + row.height + rowGap, 0);
  const height = margin * 2 + headerHeight + plotHeight + rowHeight;

  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = 'top';

  function text(label, x, y, {font = '16px system-ui', color = '#2d2230', align = 'left'} = {}) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(label, x, y);
  }

  let y = margin;
  for (const line of titleLines) {
    text(line, margin, y, {font: 'bold 22px system-ui'});
    y += 27;
  }
  if (titleLines.length) {
    text(heading[1], margin, y + 5, {color: '#665768'});
    text(heading[2], margin, y + 28, {color: '#665768'});
    ctx.fillStyle = '#f2b50f';
    ctx.fillRect(margin, y + 57, 44, 3);
    y += 72;
  }

  const plotWidth = width - margin * 2;
  if (columns) {
    const baseline = y + 150;
    const slot = plotWidth / values.length;
    ctx.fillStyle = '#95848b';
    ctx.fillRect(margin, baseline, plotWidth, 1);
    values.forEach(({share}, index) => {
      const x = margin + slot * (index + 0.5);
      const barWidth = Math.min(slot * 0.66, 52);
      ctx.fillStyle = palette(index);
      ctx.fillRect(x - barWidth / 2, baseline - share * 142, barWidth, share * 142);
      text(String(index + 1), x, baseline + 9, {align: 'center'});
    });
  } else if (pie) {
    const centerX = width / 2;
    const centerY = y + 126;
    const radius = 116;
    const labelFont = 'bold 20px system-ui';
    const categoryFont = 'bold 15px system-ui';
    const categoryOffset = radius + 24;
    ctx.font = categoryFont;
    const showLeaders = values.length > 1 && values.length <= 6 &&
      values.every(({label}) => ctx.measureText(label).width <= centerX - categoryOffset - margin);
    const leaders = [];
    let start = -Math.PI / 2;
    values.forEach(({label, share, ratio}, index) => {
      const angle = share * Math.PI * 2;
      const end = start + angle;
      ctx.beginPath();
      if (share < 1) ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = palette(index);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      const middle = start + angle / 2;
      // Fit the rectangle containing the label inside the slice and clear of the edge.
      const sliceWidth = Math.sin(Math.min(angle / 2, Math.PI / 2));
      const distance = share === 1 ? 0 : Math.min(radius * 0.77, radius / (1 + sliceWidth));
      const clearance = share === 1 ? radius : Math.min(distance * sliceWidth, radius - distance);
      ctx.font = labelFont;
      const labelRadius = Math.hypot(ctx.measureText(ratio).width / 2 + 3, 13);
      if (ratio && labelRadius <= clearance) {
        text(ratio, centerX + Math.cos(middle) * distance,
          centerY + Math.sin(middle) * distance - 12,
          {font: labelFont, color: '#ffffff', align: 'center'});
      }
      if (showLeaders) {
        leaders.push({label, x: Math.cos(middle), y: Math.sin(middle), color: palette(index)});
      }
      start = end;
    });
    for (const side of [-1, 1]) {
      const sideLabels = leaders.filter(({x}) => Math.sign(x) === side).sort((a, b) => a.y - b.y);
      let previous = centerY - radius - 22;
      sideLabels.forEach(({label, x, y: dy, color}, index) => {
        const limit = centerY + radius - 20 * (sideLabels.length - 1 - index);
        const labelY = Math.min(limit, Math.max(previous + 20, centerY + dy * (radius + 7)));
        const labelX = centerX + side * categoryOffset;
        ctx.beginPath();
        ctx.moveTo(centerX + x * radius, centerY + dy * radius);
        ctx.lineTo(centerX + side * (radius + 10), labelY);
        ctx.lineTo(labelX - side * 4, labelY);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        text(label, labelX, labelY - 9, {font: categoryFont, align: side > 0 ? 'left' : 'right'});
        previous = labelY;
      });
    }
  } else if (!horizontal) {
    const center = width / 2;
    let start = -Math.PI / 2;
    values.forEach(({share}, index) => {
      const end = start + share * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(center, y + 83, 65, start, end);
      ctx.strokeStyle = palette(index);
      ctx.lineWidth = 34;
      ctx.stroke();
      start = end;
    });
  }
  y += plotHeight;

  values.forEach(({primary, secondary, share}, index) => {
    const row = rows[index];
    const color = horizontal ? chartColors[0] : palette(index);
    if (!horizontal) {
      ctx.fillStyle = color;
      ctx.fillRect(margin, y + 4, 13, 13);
      if (columns) text(String(index + 1) + '.', margin + 21, y);
    }
    row.lines.forEach((line, i) => text(line, labelX, y + i * 20));
    text(primary, width - margin, y, {font: valueFont, color: chartColors[0], align: 'right'});
    text(secondary, width - margin, y + 20, {font: detailFont, color: '#665768', align: 'right'});
    y += row.height;
    if (horizontal) {
      ctx.fillStyle = '#e9e0dc';
      ctx.fillRect(margin, y + 2, plotWidth, 8);
      ctx.fillStyle = color;
      ctx.fillRect(margin, y + 2, share * plotWidth, 8);
    }
    y += rowGap;
  });
}
