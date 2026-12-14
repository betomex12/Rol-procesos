import { TEAMS } from '../data/roster';
import { Operator, ResolvedShift, ShiftOverride } from '../types/schedule';
import {
  auditDayCoverage,
  formatShortSpanishDate,
  formatSpanishDate,
  getDateRangeKeys,
  getWeekdaySpanish,
  resolveOperatorShift,
} from './shiftEngine';

function getExportCellColors(shift: ResolvedShift, teamId: Operator['team'], isProcess: boolean) {
  if (shift.isVacation) {
    return { bg: '#FFE4E6', text: '#9F1239', border: '#FDA4AF' };
  }
  if (shift.is12Hour) {
    return shift.shiftType === '12h_dia'
      ? { bg: '#FEF3C7', text: '#92400E', border: '#FCD34D' }
      : { bg: '#E0E7FF', text: '#3730A3', border: '#A5B4FC' };
  }
  if (!shift.isWorking) {
    return {
      bg: isProcess ? '#F8FAFC' : '#FFFFFF',
      text: '#64748B',
      border: '#CBD5E1',
    };
  }

  if (isProcess) {
    switch (teamId) {
      case 'A':
        return { bg: '#0284C7', text: '#FFFFFF', border: '#0369A1' };
      case 'B':
        return { bg: '#475569', text: '#FFFFFF', border: '#334155' };
      case 'C':
        return { bg: '#CA8A04', text: '#FFFFFF', border: '#A16207' };
      case 'D':
        return { bg: '#15803D', text: '#FFFFFF', border: '#166534' };
    }
  }

  const team = TEAMS[teamId];
  return { bg: team.surfaceBg, text: '#0F172A', border: team.borderHex };
}

export async function exportScheduleGridAsPng(params: {
  operators: Operator[];
  startDateKey: string;
  daysCount: number;
  overridesMap: Map<string, ShiftOverride>;
}): Promise<void> {
  const { operators, startDateKey, daysCount, overridesMap } = params;
  const dateKeys = getDateRangeKeys(startDateKey, daysCount);
  if (dateKeys.length === 0 || operators.length === 0) return;

  // Wait for custom fonts if available
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with system fonts if font readiness rejects
    }
  }

  const scale = 2; // Crisp HiDPI PNG for mobile/WhatsApp & print
  const paddingX = 28;
  const paddingTop = 26;
  const paddingBottom = 24;
  const titleBlockHeight = 62;
  const headerHeight = 46;
  const rowHeight = 36;
  const footerRowHeight = 30;
  const legendHeight = 34;

  const teamColWidth = 46;
  const nameColWidth = 210;
  const dayColWidth = 64;

  const tableWidth = teamColWidth + nameColWidth + dateKeys.length * dayColWidth;
  const canvasWidth = paddingX * 2 + tableWidth;
  const tableHeight = headerHeight + operators.length * rowHeight + footerRowHeight;
  const canvasHeight =
    paddingTop + titleBlockHeight + tableHeight + legendHeight + paddingBottom;

  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth * scale;
  canvas.height = canvasHeight * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(scale, scale);

  // Background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // Title & date span header
  const firstDateStr = formatSpanishDate(dateKeys[0]);
  const lastDateStr = formatSpanishDate(dateKeys[dateKeys.length - 1]);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Rol de Turnos — Personal de Procesos', paddingX, paddingTop);

  ctx.fillStyle = '#475569';
  ctx.font = '500 13px "DM Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `Periodo de ${daysCount} días: ${firstDateStr} al ${lastDateStr}`,
    paddingX,
    paddingTop + 28
  );

  // Top-right timestamp stamp
  const now = new Date();
  const generatedStr = `Generado ${String(now.getDate()).padStart(2, '0')}/${String(
    now.getMonth() + 1
  ).padStart(2, '0')}/${now.getFullYear()} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillText(generatedStr, canvasWidth - paddingX, paddingTop + 8);

  const tableX = paddingX;
  const tableY = paddingTop + titleBlockHeight;

  // Table header row
  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(tableX, tableY, teamColWidth + nameColWidth, headerHeight);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1;

  // Left header labels
  ctx.fillStyle = '#334155';
  ctx.font = '700 12px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Eq.', tableX + teamColWidth / 2, tableY + headerHeight / 2);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0F172A';
  ctx.fillText('Personal', tableX + teamColWidth + 12, tableY + headerHeight / 2);

  // Date headers
  dateKeys.forEach((dk, idx) => {
    const x = tableX + teamColWidth + nameColWidth + idx * dayColWidth;
    const isToday = idx === 0;
    ctx.fillStyle = isToday ? '#0F172A' : '#FEF3C7';
    ctx.fillRect(x, tableY, dayColWidth, headerHeight);

    ctx.fillStyle = isToday ? '#FFFFFF' : '#0F172A';
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatShortSpanishDate(dk), x + dayColWidth / 2, tableY + 15);

    ctx.fillStyle = isToday ? '#CBD5E1' : '#475569';
    ctx.font = '600 10px "DM Sans", system-ui, sans-serif';
    ctx.fillText(getWeekdaySpanish(dk, true), x + dayColWidth / 2, tableY + 32);
  });

  // Body rows
  operators.forEach((op, rowIdx) => {
    const y = tableY + headerHeight + rowIdx * rowHeight;
    const team = TEAMS[op.team];

    // Team column
    ctx.fillStyle = op.isProcess ? team.highlightBg : team.surfaceBg;
    ctx.fillRect(tableX, y, teamColWidth, rowHeight);
    ctx.fillStyle = op.isProcess ? '#FFFFFF' : team.badgeText;
    ctx.font = '700 12px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(team.id, tableX + teamColWidth / 2, y + rowHeight / 2);

    // Name column
    ctx.fillStyle = op.isProcess ? '#F1F5F9' : '#FFFFFF';
    ctx.fillRect(tableX + teamColWidth, y, nameColWidth, rowHeight);

    ctx.textAlign = 'left';
    ctx.fillStyle = op.isVacant ? '#94A3B8' : '#0F172A';
    ctx.font = op.isProcess
      ? '700 12px "DM Sans", system-ui, sans-serif'
      : '500 12px "DM Sans", system-ui, sans-serif';
    ctx.fillText(op.name, tableX + teamColWidth + 12, y + rowHeight / 2);

    if (op.isProcess) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#64748B';
      ctx.font = '500 10px "DM Sans", system-ui, sans-serif';
      ctx.fillText('Procesos', tableX + teamColWidth + nameColWidth - 10, y + rowHeight / 2);
    }

    // Shift cells
    dateKeys.forEach((dk, colIdx) => {
      const x = tableX + teamColWidth + nameColWidth + colIdx * dayColWidth;
      const shift = resolveOperatorShift(op, dk, overridesMap);
      const colors = getExportCellColors(shift, op.team, op.isProcess);

      ctx.fillStyle = colors.bg;
      ctx.fillRect(x, y, dayColWidth, rowHeight);

      ctx.fillStyle = colors.text;
      ctx.font =
        shift.is12Hour || shift.isVacation
          ? '700 10px "JetBrains Mono", monospace'
          : shift.isWorking
            ? '600 11px "JetBrains Mono", monospace'
            : '400 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(shift.shortLabel, x + dayColWidth / 2, y + rowHeight / 2);

      // Subtle marker dot for manual/plan overrides
      if (shift.isOverride) {
        ctx.fillStyle = colors.text;
        ctx.beginPath();
        ctx.arc(x + dayColWidth - 6, y + 6, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  });

  // Coverage footer row
  const footerY = tableY + headerHeight + operators.length * rowHeight;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(tableX, footerY, teamColWidth + nameColWidth, footerRowHeight);
  ctx.fillStyle = '#334155';
  ctx.font = '700 11px "DM Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Cobertura 24h Procesos', tableX + 12, footerY + footerRowHeight / 2);

  dateKeys.forEach((dk, colIdx) => {
    const x = tableX + teamColWidth + nameColWidth + colIdx * dayColWidth;
    const audit = auditDayCoverage(dk, overridesMap);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(x, footerY, dayColWidth, footerRowHeight);

    let label = 'OK';
    let color = '#15803D';
    if (audit.summaryStatus === 'both') {
      label = 'V+Emp';
      color = '#BE123C';
    } else if (audit.summaryStatus === 'gap') {
      label = 'Vacío';
      color = '#BE123C';
    } else if (audit.summaryStatus === 'overlap') {
      label = 'Empalme';
      color = '#B45309';
    }

    ctx.fillStyle = color;
    ctx.font = '700 10px "DM Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + dayColWidth / 2, footerY + footerRowHeight / 2);
  });

  // Crisp grid lines
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1;
  ctx.strokeRect(tableX, tableY, tableWidth, tableHeight);

  // Horizontal lines
  const yPositions = [tableY + headerHeight];
  for (let r = 1; r <= operators.length; r++) {
    yPositions.push(tableY + headerHeight + r * rowHeight);
  }
  yPositions.forEach((lineY) => {
    ctx.beginPath();
    ctx.moveTo(tableX, lineY);
    ctx.lineTo(tableX + tableWidth, lineY);
    ctx.stroke();
  });

  // Vertical lines
  const xPositions = [tableX + teamColWidth, tableX + teamColWidth + nameColWidth];
  for (let c = 1; c < dateKeys.length; c++) {
    xPositions.push(tableX + teamColWidth + nameColWidth + c * dayColWidth);
  }
  xPositions.forEach((lineX) => {
    ctx.beginPath();
    ctx.moveTo(lineX, tableY);
    ctx.lineTo(lineX, tableY + tableHeight);
    ctx.stroke();
  });

  // Bottom Legend
  const legendY = tableY + tableHeight + 14;
  const legendItems = [
    { label: '12h Día (06:00–18:00)', bg: '#FEF3C7', border: '#FCD34D' },
    { label: '12h Noche (18:00–06:00)', bg: '#E0E7FF', border: '#A5B4FC' },
    { label: 'Vacaciones', bg: '#FFE4E6', border: '#FDA4AF' },
    { label: 'Hoy (primer día)', bg: '#0F172A', border: '#0F172A' },
  ];

  let cursorX = paddingX;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '500 11px "DM Sans", system-ui, sans-serif';

  legendItems.forEach((item) => {
    ctx.fillStyle = item.bg;
    ctx.fillRect(cursorX, legendY, 12, 12);
    ctx.strokeStyle = item.border;
    ctx.strokeRect(cursorX, legendY, 12, 12);

    ctx.fillStyle = '#475569';
    ctx.fillText(item.label, cursorX + 18, legendY + 6);
    cursorX += 26 + ctx.measureText(item.label).width + 18;
  });

  // Download PNG
  await new Promise<void>((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `rol_turnos_${daysCount}d_${startDateKey}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
      resolve();
    }, 'image/png');
  });
}
