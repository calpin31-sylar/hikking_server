/**
 * Sélecteurs Material (style Android / React Native), en français :
 * - attachMaterialDateTimePicker(input) : calendrier puis horloge 24 h,
 *   remplit l'input au format jj/mm/aaaa hh:mm.
 * - attachMaterialDatePicker(input) : calendrier seul. L'input d'origine est
 *   masqué et conserve la valeur au format aaaa-mm-jj (lue par les filtres) ;
 *   un champ visible affiche la date en jj/mm/aaaa.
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

    function formatFrenchDate(date) {
        return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
    }

    function formatFrenchDateTime(date) {
        return `${formatFrenchDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    }

    function formatIsoDate(date) {
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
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

    function parseIso(value) {
        const match = String(value || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!match) return null;
        return new Date(+match[1], +match[2] - 1, +match[3]);
    }

    function startOfMonth(date) {
        return new Date(date.getFullYear(), date.getMonth(), 1);
    }

    /**
     * Construit le dialogue Material partagé.
     * mode: 'datetime' (calendrier puis horloge) ou 'date' (calendrier seul)
     * callbacks: { getInitial(), onConfirm(date), onClear() (optionnel) }
     */
    function createDialog(mode, callbacks) {
        const overlay = document.createElement('div');
        overlay.className = 'mdt-overlay';
        overlay.innerHTML = `
            <div class="mdt-dialog" role="dialog" aria-label="Choisir une date">
                <div class="mdt-header">
                    <div class="mdt-header-date">
                        <div class="mdt-year"></div>
                        <div class="mdt-headline"></div>
                    </div>
                    ${mode === 'datetime' ? `
                    <div class="mdt-header-time">
                        <button type="button" class="mdt-time-seg" data-mdt="seg-hours">--</button><span class="mdt-time-sep">:</span><button type="button" class="mdt-time-seg" data-mdt="seg-minutes">--</button>
                    </div>` : ''}
                </div>
                ${mode === 'datetime' ? `
                <div class="mdt-tabs">
                    <button type="button" class="mdt-tab is-active" data-mdt="tab-calendar" aria-label="Calendrier"><i class="fa-regular fa-calendar-days"></i></button>
                    <button type="button" class="mdt-tab" data-mdt="tab-clock" aria-label="Horloge"><i class="fa-regular fa-clock"></i></button>
                </div>` : ''}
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
                        <div class="mdt-clock">
                            <div class="mdt-clock-hand"></div>
                            <div class="mdt-clock-center"></div>
                            <div class="mdt-clock-numbers"></div>
                        </div>
                    </div>
                </div>
                <div class="mdt-actions">
                    ${callbacks.onClear ? '<button type="button" class="mdt-text-btn mdt-clear-btn" data-mdt="clear">Effacer</button>' : ''}
                    <span class="mdt-actions-spacer"></span>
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
        const segHours = overlay.querySelector('[data-mdt="seg-hours"]');
        const segMinutes = overlay.querySelector('[data-mdt="seg-minutes"]');
        const tabCalendar = overlay.querySelector('[data-mdt="tab-calendar"]');
        const tabClock = overlay.querySelector('[data-mdt="tab-clock"]');

        let viewMonth = startOfMonth(new Date());
        let selected = new Date();
        let clockMode = 'hours';

        function setStep(step) {
            calendarPanel.hidden = step !== 'date';
            clockPanel.hidden = step !== 'time';
            if (tabCalendar) {
                tabCalendar.classList.toggle('is-active', step === 'date');
                tabClock.classList.toggle('is-active', step === 'time');
            }
            updateHeader();
        }

        function updateHeader() {
            yearEl.textContent = selected.getFullYear();
            const weekday = selected.toLocaleDateString('fr-FR', { weekday: 'short' });
            headlineEl.textContent = `${weekday} ${selected.getDate()} ${MONTHS[selected.getMonth()]}`;
            if (segHours) {
                segHours.textContent = pad(selected.getHours());
                segMinutes.textContent = pad(selected.getMinutes());
                const onClock = !clockPanel.hidden;
                segHours.classList.toggle('is-active', onClock && clockMode === 'hours');
                segMinutes.classList.toggle('is-active', onClock && clockMode === 'minutes');
            }
        }

        function renderCalendar() {
            monthLabel.textContent = `${MONTHS[viewMonth.getMonth()]} ${viewMonth.getFullYear()}`;
            daysEl.innerHTML = '';
            const offset = (startOfMonth(viewMonth).getDay() + 6) % 7;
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
                const sameMonth =
                    viewMonth.getMonth() === selected.getMonth() &&
                    viewMonth.getFullYear() === selected.getFullYear();
                if (sameMonth && day === selected.getDate()) btn.classList.add('is-selected');
                if (
                    day === today.getDate() &&
                    viewMonth.getMonth() === today.getMonth() &&
                    viewMonth.getFullYear() === today.getFullYear()
                ) {
                    btn.classList.add('is-today');
                }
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
                    if (mode === 'datetime') {
                        setStep('time');
                        clockMode = 'hours';
                        renderClock();
                    }
                });
                daysEl.appendChild(btn);
            }
        }

        function renderClock() {
            updateHeader();
            clockNumbers.innerHTML = '';

            if (clockMode === 'hours') {
                for (let hour = 0; hour < 24; hour++) {
                    const ring = hour < 12 ? 'inner' : 'outer';
                    const angle = (hour % 12) * 30 - 90;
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
                // L'aiguille s'arrête sur la pastille sélectionnée :
                // sa longueur = rayon de l'anneau (intérieur 24%, extérieur 38%)
                const hour = selected.getHours();
                clockHand.style.transform = `rotate(${(hour % 12) * 30}deg)`;
                clockHand.style.height = hour < 12 ? '24%' : '38%';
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
                clockHand.style.height = '38%';
            }
        }

        function open() {
            selected = callbacks.getInitial() || new Date();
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
            callbacks.onConfirm(selected);
            close();
        });
        if (callbacks.onClear) {
            overlay.querySelector('[data-mdt="clear"]').addEventListener('click', () => {
                callbacks.onClear();
                close();
            });
        }
        if (tabCalendar) {
            tabCalendar.addEventListener('click', () => {
                setStep('date');
                renderCalendar();
            });
            tabClock.addEventListener('click', () => {
                setStep('time');
                renderClock();
            });
            segHours.addEventListener('click', () => {
                clockMode = 'hours';
                setStep('time');
                renderClock();
            });
            segMinutes.addEventListener('click', () => {
                clockMode = 'minutes';
                setStep('time');
                renderClock();
            });
        }
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) close();
        });

        return { open, close };
    }

    /** Champ date + heure : remplit l'input en jj/mm/aaaa hh:mm. */
    function attachMaterialDateTimePicker(input) {
        if (!input || input.dataset.mdtAttached === 'true') return;
        input.dataset.mdtAttached = 'true';
        input.readOnly = true;
        input.placeholder = input.placeholder || 'jj/mm/aaaa hh:mm';

        const dialog = createDialog('datetime', {
            getInitial: () => parseFrench(input.value),
            onConfirm: (date) => {
                input.value = formatFrenchDateTime(date);
                input.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });

        input.addEventListener('click', dialog.open);
        input.addEventListener('focus', dialog.open);
    }

    /**
     * Champ date seule : l'input d'origine est masqué et garde la valeur en
     * aaaa-mm-jj ; un champ visible affiche jj/mm/aaaa. Bouton Effacer inclus.
     */
    function attachMaterialDatePicker(input) {
        if (!input || input.dataset.mdtAttached === 'true') return;
        input.dataset.mdtAttached = 'true';

        const display = document.createElement('input');
        display.type = 'text';
        display.readOnly = true;
        display.placeholder = 'jj/mm/aaaa';
        display.autocomplete = 'off';
        if (input.getAttribute('style')) display.setAttribute('style', input.getAttribute('style'));
        if (input.className) display.className = input.className;
        input.style.display = 'none';
        input.insertAdjacentElement('afterend', display);

        function syncDisplay() {
            const date = parseIso(input.value);
            display.value = date ? formatFrenchDate(date) : '';
        }
        syncDisplay();
        input.addEventListener('input', syncDisplay);

        const dialog = createDialog('date', {
            getInitial: () => parseIso(input.value),
            onConfirm: (date) => {
                input.value = formatIsoDate(date);
                syncDisplay();
                input.dispatchEvent(new Event('change', { bubbles: true }));
            },
            onClear: () => {
                input.value = '';
                syncDisplay();
                input.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });

        display.addEventListener('click', dialog.open);
        display.addEventListener('focus', dialog.open);
    }

    global.attachMaterialDateTimePicker = attachMaterialDateTimePicker;
    global.attachMaterialDatePicker = attachMaterialDatePicker;
    global.formatFrenchDateTime = formatFrenchDateTime;
})(window);
