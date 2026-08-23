/**
 * Sélecteur date + heure Material (style Android / React Native).
 * Calendrier français, puis horloge analogique 24 h.
 * Remplit l'input au format jj/mm/aaaa hh:mm.
 */
(function (global) {
    const MONTHS = [
        'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
        'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'
    ];
    const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

    function pad(n) {
        return String(n).padStart(2, '0');
    }

    function formatFrench(date) {
        return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }

    function parseFrench(value) {
        const match = String(value || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})(?: (\d{2}):(\d{2}))?$/);
        if (!match) return null;
        const date = new Date(+match[3], +match[2] - 1, +match[1], +(match[4] || 0), +(match[5] || 0));
        if (
            date.getFullYear() !== +match[3] ||
            date.getMonth() !== +match[2] - 1 ||
            date.getDate() !== +match[1]
        ) {
            return null;
        }
        return date;
    }

    function startOfMonth(date) {
        return new Date(date.getFullYear(), date.getMonth(), 1);
    }

    function attachMaterialDateTimePicker(input) {
        if (!input || input.dataset.mdtAttached === 'true') return;
        input.dataset.mdtAttached = 'true';
        input.readOnly = true;
        input.placeholder = input.placeholder || 'jj/mm/aaaa hh:mm';

        const overlay = document.createElement('div');
        overlay.className = 'mdt-overlay';
        overlay.innerHTML = `
            <div class="mdt-dialog" role="dialog" aria-label="Choisir une date et une heure">
                <div class="mdt-header">
                    <div class="mdt-year"></div>
                    <div class="mdt-headline"></div>
                </div>
                <div class="mdt-body">
                    <div class="mdt-panel mdt-calendar-panel">
                        <div class="mdt-month-nav">
                            <button type="button" class="mdt-nav-btn" data-mdt="prev" aria-label="Mois précédent">‹</button>
                            <div class="mdt-month-label"></div>
                            <button type="button" class="mdt-nav-btn" data-mdt="next" aria-label="Mois suivant">›</button>
                        </div>
                        <div class="mdt-weekdays">${WEEKDAYS.map((d) => `<span>${d}</span>`).join('')}</div>
                        <div class="mdt-days"></div>
                    </div>
                    <div class="mdt-panel mdt-clock-panel" hidden>
                        <div class="mdt-clock-switch">
                            <button type="button" class="mdt-clock-tab is-active" data-mdt="hours">Heures</button>
                            <button type="button" class="mdt-clock-tab" data-mdt="minutes">Minutes</button>
                        </div>
                        <div class="mdt-clock">
                            <div class="mdt-clock-hand"></div>
                            <div class="mdt-clock-center"></div>
                            <div class="mdt-clock-numbers"></div>
                        </div>
                    </div>
                </div>
                <div class="mdt-actions">
                    <button type="button" class="mdt-text-btn" data-mdt="cancel">Annuler</button>
                    <button type="button" class="mdt-text-btn" data-mdt="ok">OK</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        const yearEl = overlay.querySelector('.mdt-year');
        const headlineEl = overlay.querySelector('.mdt-headline');
        const monthLabel = overlay.querySelector('.mdt-month-label');
        const daysEl = overlay.querySelector('.mdt-days');
        const calendarPanel = overlay.querySelector('.mdt-calendar-panel');
        const clockPanel = overlay.querySelector('.mdt-clock-panel');
        const clockNumbers = overlay.querySelector('.mdt-clock-numbers');
        const clockHand = overlay.querySelector('.mdt-clock-hand');
        const hourTab = overlay.querySelector('[data-mdt="hours"]');
        const minuteTab = overlay.querySelector('[data-mdt="minutes"]');

        let viewMonth = startOfMonth(new Date());
        let selected = new Date();
        let clockMode = 'hours';

        function setStep(step) {
            calendarPanel.hidden = step !== 'date';
            clockPanel.hidden = step !== 'time';
        }

        function updateHeader() {
            yearEl.textContent = selected.getFullYear();
            const weekday = selected.toLocaleDateString('fr-FR', { weekday: 'short' });
            headlineEl.textContent = `${weekday} ${selected.getDate()} ${MONTHS[selected.getMonth()]}  ·  ${pad(selected.getHours())}:${pad(selected.getMinutes())}`;
        }

        function renderCalendar() {
            monthLabel.textContent = `${MONTHS[viewMonth.getMonth()]} ${viewMonth.getFullYear()}`;
            daysEl.innerHTML = '';
            const first = startOfMonth(viewMonth);
            const offset = (first.getDay() + 6) % 7;
            const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();
            const today = new Date();

            for (let i = 0; i < offset; i++) {
                const empty = document.createElement('span');
                empty.className = 'mdt-day is-empty';
                daysEl.appendChild(empty);
            }
            for (let day = 1; day <= daysInMonth; day++) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'mdt-day';
                btn.textContent = day;
                const isSelected =
                    day === selected.getDate() &&
                    viewMonth.getMonth() === selected.getMonth() &&
                    viewMonth.getFullYear() === selected.getFullYear();
                const isToday =
                    day === today.getDate() &&
                    viewMonth.getMonth() === today.getMonth() &&
                    viewMonth.getFullYear() === today.getFullYear();
                if (isSelected) btn.classList.add('is-selected');
                if (isToday) btn.classList.add('is-today');
                btn.addEventListener('click', () => {
                    selected = new Date(
                        viewMonth.getFullYear(),
                        viewMonth.getMonth(),
                        day,
                        selected.getHours(),
                        selected.getMinutes()
                    );
                    renderCalendar();
                    updateHeader();
                    setStep('time');
                    clockMode = 'hours';
                    renderClock();
                });
                daysEl.appendChild(btn);
            }
        }

        function renderClock() {
            hourTab.classList.toggle('is-active', clockMode === 'hours');
            minuteTab.classList.toggle('is-active', clockMode === 'minutes');
            clockNumbers.innerHTML = '';

            if (clockMode === 'hours') {
                for (let hour = 0; hour < 24; hour++) {
                    const ring = hour < 12 ? 'inner' : 'outer';
                    const index = hour % 12;
                    const angle = index * 30 - 90;
                    const radius = ring === 'outer' ? 38 : 24;
                    const el = document.createElement('button');
                    el.type = 'button';
                    el.className = `mdt-clock-num mdt-clock-${ring}`;
                    if (hour === selected.getHours()) el.classList.add('is-selected');
                    el.textContent = pad(hour);
                    el.style.left = `calc(50% + ${Math.cos((angle * Math.PI) / 180) * radius}%)`;
                    el.style.top = `calc(50% + ${Math.sin((angle * Math.PI) / 180) * radius}%)`;
                    el.addEventListener('click', () => {
                        selected.setHours(hour);
                        clockMode = 'minutes';
                        updateHeader();
                        renderClock();
                    });
                    clockNumbers.appendChild(el);
                }
                const hour = selected.getHours();
                const angle = (hour % 12) * 30;
                const length = hour < 12 ? 38 : 54;
                clockHand.style.transform = `rotate(${angle}deg)`;
                clockHand.style.height = `${length}%`;
            } else {
                for (let minute = 0; minute < 60; minute += 5) {
                    const angle = minute * 6 - 90;
                    const el = document.createElement('button');
                    el.type = 'button';
                    el.className = 'mdt-clock-num mdt-clock-outer';
                    if (minute === selected.getMinutes()) el.classList.add('is-selected');
                    el.textContent = pad(minute);
                    el.style.left = `calc(50% + ${Math.cos((angle * Math.PI) / 180) * 38}%)`;
                    el.style.top = `calc(50% + ${Math.sin((angle * Math.PI) / 180) * 38}%)`;
                    el.addEventListener('click', () => {
                        selected.setMinutes(minute);
                        updateHeader();
                        renderClock();
                    });
                    clockNumbers.appendChild(el);
                }
                clockHand.style.transform = `rotate(${selected.getMinutes() * 6}deg)`;
                clockHand.style.height = '54%';
            }
        }

        function open() {
            selected = parseFrench(input.value) || new Date();
            viewMonth = startOfMonth(selected);
            clockMode = 'hours';
            setStep('date');
            renderCalendar();
            updateHeader();
            overlay.classList.add('is-open');
        }

        function close() {
            overlay.classList.remove('is-open');
        }

        overlay.querySelector('[data-mdt="prev"]').addEventListener('click', () => {
            viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1);
            renderCalendar();
        });
        overlay.querySelector('[data-mdt="next"]').addEventListener('click', () => {
            viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1);
            renderCalendar();
        });
        overlay.querySelector('[data-mdt="cancel"]').addEventListener('click', close);
        overlay.querySelector('[data-mdt="ok"]').addEventListener('click', () => {
            input.value = formatFrench(selected);
            input.dispatchEvent(new Event('change', { bubbles: true }));
            close();
        });
        hourTab.addEventListener('click', () => {
            clockMode = 'hours';
            renderClock();
        });
        minuteTab.addEventListener('click', () => {
            clockMode = 'minutes';
            renderClock();
        });
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) close();
        });
        input.addEventListener('click', open);
        input.addEventListener('focus', () => {
            if (!overlay.classList.contains('is-open')) open();
        });
    }

    global.attachMaterialDateTimePicker = attachMaterialDateTimePicker;
    global.formatFrenchDateTime = formatFrench;
})(window);
