(function () {
      'use strict';

      const SVG_NS = 'http://www.w3.org/2000/svg';

      // Dane: Scena A (2000–2024)
      // Recykling (%): 25.0 -> 49.4; Masa odpadów (kg/os.): 485 -> 517
      // Mapujemy masę odpadów (475–525 kg) na skalę 20–60% dla przejrzystego porównania dynamiki
      const YEARS = [2000, 2004, 2008, 2012, 2016, 2020, 2024];
      const X_TICKS = [2000, 2008, 2016, 2024];
      const RECYCLING = [25.0, 30.5, 36.0, 41.5, 45.8, 48.0, 49.4];
      const WASTE_KG = [485, 491, 499, 495, 504, 521, 517];
      const WASTE_MAPPED = WASTE_KG.map((kg) => 20 + ((kg - 475) / (525 - 475)) * 40);

      // Dane: Scena B (Strumienie odpadów na mieszkańca, kg/rok, UE-27)
      const WASTE_STREAMS = [
        { label: 'Opakowania', value: 181, color: '#D95D24', accent: true },
        { label: 'Odpady zmieszane', value: 171, color: '#8C857B', accent: false },
        { label: 'Odpady żywnościowe', value: 129, color: '#ABA49A', accent: false },
        { label: 'Plastikowe opakowania', value: 36, color: '#C7C1B7', accent: false }
      ];

      // Dane: Scena C (Różnica masy odpadów na mieszkańca względem średniej UE = 517 kg/os., w kg)
      // Wartości ujemne = mniej śmieci niż średnia UE (korzystniej), dodatnie = więcej niż średnia UE
      const COUNTRIES = [
        { name: 'Polska', diffKg: -150, totalKg: 367, rec: 41, color: '#1D4ED8', leader: true },
        { name: 'Belgia', diffKg: -92, totalKg: 425, rec: 55, color: '#1D4ED8', leader: true },
        { name: 'Słowenia', diffKg: -22, totalKg: 495, rec: 60, color: '#1D4ED8', leader: true },
        { name: 'Francja', diffKg: 21, totalKg: 538, rec: 44, color: '#8C857B', leader: false },
        { name: 'Niemcy', diffKg: 83, totalKg: 600, rec: 68, color: '#D95D24', leader: false, high: true },
        { name: 'Dania', diffKg: 283, totalKg: 800, rec: 58, color: '#D95D24', leader: false, high: true }
      ];

      const HEADER_META = {
        '2':  { title: 'Recykling odpadów komunalnych', unit: 'Udział w odpadach komunalnych (%)' },
        '3A': { title: 'Recykling odpadów komunalnych', unit: 'Udział w odpadach komunalnych (%)' },
        '3B': { title: 'Recykling odpadów komunalnych', unit: 'Udział w odpadach komunalnych (%)' },
        '4':  { title: 'Recykling kontra masa odpadów na mieszkańca', unit: 'Recykling (%) oraz dynamika masy odpadów (kg/os.)' },
        '5A': { title: 'Recykling kontra masa odpadów na mieszkańca', unit: 'Recykling (%) oraz dynamika masy odpadów (kg/os.)' },
        '5B': { title: 'Co najbardziej obciąża europejskie kosze?', unit: 'Masa odpadów na mieszkańca (kg / rok)' },
        '6':  { title: 'Masa odpadów na mieszkańca względem średniej UE', unit: 'Odchylenie od średniej UE 517 kg/os. (kg)' }
      };

      const STEP_ORDER = ['2', '3A', '3B', '4', '5A', '5B', '6'];

      const graphicEl = document.getElementById('scrolly-graphic');
      const captionEl = document.getElementById('chart-caption');
      const unitEl = document.getElementById('chart-unit');
      const tooltipEl = document.getElementById('chart-tooltip');
      const sceneA = document.getElementById('scene-a');
      const sceneB = document.getElementById('scene-b');
      const sceneC = document.getElementById('scene-c');
      const stepEls = Array.from(document.querySelectorAll('.step'));
      const step5AEl = document.querySelector('[data-step="5A"]');

      let activeStep = null;
      let wasteLen = 0;

      function svgEl(tag, attrs = {}, text = '') {
        const el = document.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) {
          el.setAttribute(k, v);
        }
        if (text !== '') el.textContent = text;
        return el;
      }

      function showTooltip(e, heading, detail) {
        tooltipEl.innerHTML = `<strong style="font-weight:700;">${heading}</strong><br><span style="color:#D6D0C4;">${detail}</span>`;
        tooltipEl.style.left = `${e.clientX}px`;
        tooltipEl.style.top = `${e.clientY - 10}px`;
        tooltipEl.classList.add('visible');
      }

      function hideTooltip() {
        tooltipEl.classList.remove('visible');
      }

      // -----------------------------------------------------------------------
      // BUDOWA WYKRESÓW SVG (SCENA A, SCENA B, SCENA C)
      // -----------------------------------------------------------------------
      function buildSceneA() {
        const gridGroup = document.getElementById('scene-a-grid');
        const hitsGroup = document.getElementById('scene-a-hits');
        const base50Line = document.getElementById('baseline-50');
        const recycleLine = document.getElementById('line-recycle');
        const wasteLine = document.getElementById('line-waste');
        const recycleArea = document.getElementById('recycle-area');
        const divArea = document.getElementById('scene-a-divergence');
        const recycleLabel = document.getElementById('label-recycle');
        const wasteLabel = document.getElementById('label-waste');
        const callout3 = document.getElementById('callout-step3');

        const left = 56;
        const right = 606;
        const top = 46;
        const bottom = 434;
        const yMin = 15;
        const yMax = 65;
        const xMin = 2000;
        const xMax = 2024;

        const xPos = (yr) => left + ((yr - xMin) / (xMax - xMin)) * (right - left);
        const yPos = (val) => bottom - ((val - yMin) / (yMax - yMin)) * (bottom - top);

        gridGroup.innerHTML = '';
        hitsGroup.innerHTML = '';
        recycleLabel.innerHTML = '';
        wasteLabel.innerHTML = '';
        callout3.innerHTML = '';

        // Poziome linie siatki i etykiety osi Y (20%, 35%, 50%, 60%)
        [20, 35, 50, 60].forEach((val) => {
          const y = yPos(val);
          const is50 = val === 50;
          gridGroup.appendChild(svgEl('line', {
            x1: left,
            y1: y,
            x2: right,
            y2: y,
            stroke: is50 ? '#A8A298' : '#E5E0D5',
            'stroke-width': is50 ? '1.8' : '1.2'
          }));
          gridGroup.appendChild(svgEl('text', {
            x: left - 12,
            y: y + 5,
            'text-anchor': 'end',
            'font-size': '15',
            'font-weight': is50 ? '800' : '600',
            fill: is50 ? '#1A1917' : '#6E6960'
          }, `${val}%`));
        });

        // Pionowe linie siatki i etykiety osi X
        X_TICKS.forEach((yr) => {
          const x = xPos(yr);
          gridGroup.appendChild(svgEl('line', {
            x1: x,
            y1: top,
            x2: x,
            y2: bottom,
            stroke: '#ECE7DC',
            'stroke-width': '1'
          }));
          gridGroup.appendChild(svgEl('text', {
            x: x,
            y: bottom + 28,
            'text-anchor': 'middle',
            'font-size': '15',
            'font-weight': '600',
            fill: '#6E6960'
          }, String(yr)));
        });

        base50Line.setAttribute('x1', left);
        base50Line.setAttribute('x2', right);
        base50Line.setAttribute('y1', yPos(50));
        base50Line.setAttribute('y2', yPos(50));

        const rCoords = YEARS.map((yr, i) => ({
          yr,
          val: RECYCLING[i],
          x: xPos(yr),
          y: yPos(RECYCLING[i])
        }));
        const wCoords = YEARS.map((yr, i) => ({
          yr,
          kg: WASTE_KG[i],
          mappedVal: WASTE_MAPPED[i],
          x: xPos(yr),
          y: yPos(WASTE_MAPPED[i])
        }));

        const rPath = rCoords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        const wPath = wCoords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

        const rAreaPath =
          `${rPath} L ${rCoords[rCoords.length - 1].x.toFixed(1)} ${bottom} L ${rCoords[0].x.toFixed(1)} ${bottom} Z`;
        recycleArea.setAttribute('d', rAreaPath);

        const divPath =
          wCoords.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
          ' ' +
          [...rCoords].reverse().map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') +
          ' Z';
        divArea.setAttribute('d', divPath);

        recycleLine.setAttribute('d', rPath);
        wasteLine.setAttribute('d', wPath);

        const rLen = recycleLine.getTotalLength();
        wasteLen = wasteLine.getTotalLength();

        recycleLine.style.strokeDasharray = rLen;
        recycleLine.style.strokeDashoffset = '0';

        wasteLine.style.strokeDasharray = wasteLen;
        wasteLine.style.strokeDashoffset = wasteLen;
        wasteLine.style.opacity = '0';

        // Etykieta końcowa: Recykling (49,4%) — przesunięta lekko w dół, aby nie stykała się z etykietą odpadów
        const lastR = rCoords[rCoords.length - 1];
        recycleLabel.appendChild(svgEl('circle', {
          id: 'recycle-pulse',
          cx: lastR.x,
          cy: lastR.y,
          r: '7',
          fill: 'none',
          stroke: '#1D4ED8',
          'stroke-width': '2.5',
          opacity: '0'
        }));
        recycleLabel.appendChild(svgEl('circle', {
          cx: lastR.x,
          cy: lastR.y,
          r: '7.5',
          fill: '#1D4ED8',
          stroke: '#F4F1EA',
          'stroke-width': '2.5'
        }));
        recycleLabel.appendChild(svgEl('text', {
          x: lastR.x + 16,
          y: lastR.y + 18,
          'font-size': '15.5',
          'font-weight': '700',
          fill: '#1A1917'
        }, 'Recykling'));
        recycleLabel.appendChild(svgEl('text', {
          x: lastR.x + 16,
          y: lastR.y + 42,
          'font-size': '21',
          'font-weight': '800',
          fill: '#1D4ED8'
        }, '49,4%'));

        // Etykieta końcowa: Masa odpadów (517 kg/os.) — przesunięta lekko w górę dla czystego odstępu
        const lastW = wCoords[wCoords.length - 1];
        wasteLabel.appendChild(svgEl('circle', {
          cx: lastW.x,
          cy: lastW.y,
          r: '7.5',
          fill: '#D95D24',
          stroke: '#F4F1EA',
          'stroke-width': '2.5'
        }));
        wasteLabel.appendChild(svgEl('text', {
          x: lastW.x + 16,
          y: lastW.y - 26,
          'font-size': '15.5',
          'font-weight': '700',
          fill: '#1A1917'
        }, 'Odpady / os.'));
        wasteLabel.appendChild(svgEl('text', {
          x: lastW.x + 16,
          y: lastW.y - 2,
          'font-size': '21',
          'font-weight': '800',
          fill: '#D95D24'
        }, '517 kg'));

        // Adnotacja na wykresie w Kroku 3B
        const boxX = 250;
        const boxY = 98;
        callout3.appendChild(svgEl('rect', {
          x: boxX,
          y: boxY,
          width: 244,
          height: 52,
          rx: 12,
          fill: '#1A1917'
        }));
        callout3.appendChild(svgEl('text', {
          x: boxX + 122,
          y: boxY + 32,
          'text-anchor': 'middle',
          'font-size': '16',
          'font-weight': '700',
          fill: '#F4F1EA'
        }, 'Ale czy to cały obraz?'));

        // Tooltipy dla punktów recyklingu i masy odpadów
        rCoords.forEach((pt) => {
          const dot = svgEl('circle', {
            cx: pt.x,
            cy: pt.y,
            r: '11',
            fill: 'transparent',
            style: 'cursor: pointer;'
          });
          dot.addEventListener('mousemove', (e) => {
            showTooltip(e, `Recykling (${pt.yr} r.)`, `Udział: ${pt.val.toFixed(1).replace('.', ',')}% odpadów komunalnych`);
          });
          dot.addEventListener('mouseleave', hideTooltip);
          hitsGroup.appendChild(dot);
        });

        wCoords.forEach((pt) => {
          const dot = svgEl('circle', {
            cx: pt.x,
            cy: pt.y,
            r: '11',
            fill: 'transparent',
            class: 'waste-hit',
            style: 'cursor: pointer; display: none;'
          });
          dot.addEventListener('mousemove', (e) => {
            const diff = pt.kg - 485;
            const sign = diff > 0 ? '+' : '';
            showTooltip(e, `Odpady komunalne (${pt.yr} r.)`, `${pt.kg} kg / osobę (${sign}${diff} kg vs 2000 r.)`);
          });
          dot.addEventListener('mouseleave', hideTooltip);
          hitsGroup.appendChild(dot);
        });
      }

      function buildSceneB() {
        const container = document.getElementById('scene-b-content');
        container.innerHTML = '';

        const leftLabel = 20;
        const barStart = 236;
        const maxBarWidth = 370;
        const maxVal = 200;
        const startY = 58;
        const rowGap = 102;

        WASTE_STREAMS.forEach((item, idx) => {
          const y = startY + idx * rowGap;
          const targetWidth = Math.round((item.value / maxVal) * maxBarWidth);

          const g = svgEl('g', { class: 'bar-group' });

          g.appendChild(svgEl('text', {
            x: leftLabel,
            y: y + 29,
            'font-size': item.accent ? '18' : '16.5',
            'font-weight': item.accent ? '800' : '600',
            fill: item.accent ? '#1A1917' : '#4E4942'
          }, item.label));

          g.appendChild(svgEl('rect', {
            x: barStart,
            y: y + 2,
            width: maxBarWidth,
            height: 42,
            rx: 9,
            fill: '#E7E2D8'
          }));

          const fillRect = svgEl('rect', {
            x: barStart,
            y: y + 2,
            width: '0',
            height: 42,
            rx: 9,
            fill: item.color,
            class: 'bar-fill',
            'data-w': targetWidth
          });
          g.appendChild(fillRect);

          // Wartość umieszczona wyraźnie poza torem słupka, aby nie nachodziła na jego krawędź
          g.appendChild(svgEl('text', {
            x: barStart + maxBarWidth + 16,
            y: y + 30,
            'font-size': item.accent ? '21' : '18',
            'font-weight': '800',
            fill: item.accent ? '#D95D24' : '#2E2B27'
          }, `${item.value} kg`));

          g.addEventListener('mousemove', (e) => {
            showTooltip(e, item.label, `Roczna masa na mieszkańca UE: ${item.value} kg`);
          });
          g.addEventListener('mouseleave', hideTooltip);

          container.appendChild(g);
        });
      }

      function buildSceneC() {
        const container = document.getElementById('scene-c-content');
        container.innerHTML = '';

        const labelX = 116;
        const plotLeft = 232;
        const plotRight = 640;
        const minVal = -235;
        const maxVal = 310;
        const topY = 48;
        const rowGap = 68;

        const valToX = (val) => plotLeft + ((val - minVal) / (maxVal - minVal)) * (plotRight - plotLeft);
        const zeroX = valToX(0);
        const bottomY = topY + (COUNTRIES.length - 1) * rowGap + 28;

        // Pionowe linie pomocnicze
        [-150, 0, 150, 300].forEach((tick) => {
          const x = valToX(tick);
          const isZero = tick === 0;
          container.appendChild(svgEl('line', {
            x1: x,
            y1: topY - 14,
            x2: x,
            y2: bottomY,
            stroke: isZero ? '#78716C' : '#E5E0D5',
            'stroke-width': isZero ? '2' : '1.2'
          }));
          container.appendChild(svgEl('text', {
            x: x,
            y: bottomY + 24,
            'text-anchor': 'middle',
            'font-size': '14',
            'font-weight': isZero ? '800' : '600',
            fill: isZero ? '#1A1917' : '#6E6960'
          }, `${tick > 0 ? '+' + tick : tick} kg`));
        });

        // Podpis linii bazowej średniej UE (517 kg/os.)
        container.appendChild(svgEl('text', {
          x: zeroX + 8,
          y: topY - 10,
          'font-size': '13.5',
          'font-weight': '700',
          fill: '#2E2B27'
        }, 'Średnia UE (517 kg)'));

        COUNTRIES.forEach((c, idx) => {
          const cy = topY + idx * rowGap + 6;
          const targetX = valToX(c.diffKg);
          const isPositive = c.diffKg >= 0;
          const sign = c.diffKg > 0 ? '+' : '';

          const g = svgEl('g', { class: 'lollipop-group' });

          g.appendChild(svgEl('rect', {
            x: 12,
            y: cy - 24,
            width: plotRight + 85,
            height: 48,
            rx: 8,
            class: 'lollipop-hover-bg'
          }));

          // Równa kolumna nazw państw po lewej stronie z wyraźnym buforem od strefy etykiet wartości
          g.appendChild(svgEl('text', {
            x: labelX,
            y: cy + 6,
            'text-anchor': 'end',
            'font-size': '17.5',
            'font-weight': '700',
            fill: c.leader ? '#1D4ED8' : (c.high ? '#D95D24' : '#1A1917')
          }, c.name));

          const stem = svgEl('line', {
            x1: zeroX,
            y1: cy,
            x2: zeroX,
            y2: cy,
            stroke: c.color,
            'stroke-width': c.leader || c.high ? '6.5' : '4.5',
            'stroke-linecap': 'round',
            class: 'lollipop-stem',
            'data-x2': targetX
          });
          g.appendChild(stem);

          const dot = svgEl('circle', {
            cx: zeroX,
            cy: cy,
            r: c.leader || c.high ? '8.5' : '6.5',
            fill: c.color,
            stroke: '#F4F1EA',
            'stroke-width': '2',
            class: 'lollipop-dot',
            'data-cx': targetX
          });
          g.appendChild(dot);

          const valTextX = isPositive ? targetX + 14 : targetX - 14;
          const valAnchor = isPositive ? 'start' : 'end';
          g.appendChild(svgEl('text', {
            x: valTextX,
            y: cy + 6,
            'text-anchor': valAnchor,
            'font-size': '16',
            'font-weight': '800',
            fill: c.leader ? '#1D4ED8' : (c.high ? '#D95D24' : '#2E2B27')
          }, `${sign}${c.diffKg} kg`));

          g.addEventListener('mousemove', (e) => {
            showTooltip(e, `${c.name} (${c.totalKg} kg / os.)`, `Odchylenie od średniej UE: ${sign}${c.diffKg} kg • Recykling: ${c.rec}%`);
          });
          g.addEventListener('mouseleave', hideTooltip);

          container.appendChild(g);
        });
      }

      // -----------------------------------------------------------------------
      // PRZEŁĄCZANIE KROKÓW (2, 3A, 3B, 4, 5A, 5B, 6)
      // -----------------------------------------------------------------------
      function setStep(stepId) {
        if (stepId === activeStep) return;
        activeStep = stepId;

        const currentIdx = STEP_ORDER.indexOf(stepId);
        const idx5A = STEP_ORDER.indexOf('5A');

        stepEls.forEach((el) => {
          el.classList.toggle('is-active', el.dataset.step === stepId);
        });

        if (step5AEl) {
          step5AEl.classList.toggle('is-dismissed', currentIdx > idx5A);
        }

        graphicEl.classList.toggle('is-dimmed', stepId === '5A');

        const meta = HEADER_META[stepId];
        if (meta) {
          captionEl.textContent = meta.title;
          unitEl.textContent = meta.unit;
        }
        hideTooltip();

        const showA = stepId === '2' || stepId === '3A' || stepId === '3B' || stepId === '4' || stepId === '5A';
        sceneA.classList.toggle('is-visible', showA);
        sceneB.classList.toggle('is-visible', stepId === '5B');
        sceneC.classList.toggle('is-visible', stepId === '6');

        if (showA) {
          const base50 = document.getElementById('baseline-50');
          const callout = document.getElementById('callout-step3');
          const pulse = document.getElementById('recycle-pulse');
          const wLine = document.getElementById('line-waste');
          const wLabel = document.getElementById('label-waste');
          const rArea = document.getElementById('recycle-area');
          const divArea = document.getElementById('scene-a-divergence');
          const wHits = sceneA.querySelectorAll('.waste-hit');

          const showWaste = stepId === '4' || stepId === '5A';

          base50.setAttribute('opacity', stepId === '2' ? '0' : '1');
          callout.setAttribute('opacity', stepId === '3B' ? '1' : '0');
          rArea.setAttribute('opacity', showWaste ? '0' : '1');

          if (pulse) {
            pulse.classList.toggle('pulse-ring', stepId === '3B');
            pulse.setAttribute('opacity', stepId === '3B' ? '0.8' : '0');
          }

          wLine.style.strokeDashoffset = showWaste ? '0' : wasteLen;
          wLine.style.opacity = showWaste ? '1' : '0';
          wLabel.setAttribute('opacity', showWaste ? '1' : '0');
          divArea.setAttribute('opacity', showWaste ? '1' : '0');
          wHits.forEach((hit) => {
            hit.style.display = showWaste ? 'block' : 'none';
          });
        }

        if (stepId === '5B') {
          requestAnimationFrame(() => {
            sceneB.querySelectorAll('.bar-fill').forEach((bar) => {
              bar.setAttribute('width', bar.dataset.w);
            });
          });
        } else {
          sceneB.querySelectorAll('.bar-fill').forEach((bar) => {
            bar.setAttribute('width', '0');
          });
        }

        if (stepId === '6') {
          requestAnimationFrame(() => {
            sceneC.querySelectorAll('.lollipop-stem').forEach((s) => {
              s.setAttribute('x2', s.dataset.x2);
            });
            sceneC.querySelectorAll('.lollipop-dot').forEach((d) => {
              d.setAttribute('cx', d.dataset.cx);
            });
          });
        }
      }

      // -----------------------------------------------------------------------
      // DETEKCJA SCROLLA (100% VANILLA JS)
      // -----------------------------------------------------------------------
      let ticking = false;

      function updateOnScroll() {
        ticking = false;

        const targetY = window.innerHeight * 0.5;
        let closestStep = '2';
        let minDist = Infinity;

        stepEls.forEach((el) => {
          const rect = el.getBoundingClientRect();
          const center = rect.top + rect.height / 2;
          const dist = Math.abs(center - targetY);
          if (dist < minDist) {
            minDist = dist;
            closestStep = el.dataset.step;
          }
        });

        setStep(closestStep);
      }

      function onScroll() {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateOnScroll);
        }
      }

      document.addEventListener('DOMContentLoaded', () => {
        buildSceneA();
        buildSceneB();
        buildSceneC();
        setStep('2');
        updateOnScroll();

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
      });
    })();
