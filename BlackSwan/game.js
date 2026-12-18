'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const items = [['מראה', 'mirror'], ['נעלי פוינט', 'shoes'], ['מסרק', 'comb'], ['מגבת', 'towel'], ['פלטת צלליות', 'palette'], ['סיכת שיער', 'pins'], ['נוצות', 'feathers'], ['שמלה שחורה', 'dress'], ['מסכה שחורה', 'mask']];
const collected = new Set();
let scene = 0, room = 1, queue = [], busy = false, ended = false, reacting = false, timer, thoughtDone = new Set();
const audio = $('#score'), toggle = $('#sound-toggle');
let track = -2, enabled = true, serial = 0;
const songs = ["Tchaikovsky Swan Lake, Op. 20, Act II No. 10, Scene. Moderato - Orchestre Symphonique De Montreal (youtube).mp3", "13 It's My Time.mp3", "15 Perfection.mp3"];
const finaleOffset = 166;
let scoreReady = false, scoreDelay = 0, scoreNotBefore = 0;
function play() {

    if (enabled && track >= 0 && scoreReady && performance.now() >= scoreNotBefore)
        audio.play().catch(() => { });
}
let fadeFrame = 0, fadeStart = null, masterVolume = 1, scoreGain = 1;
function applyScoreVolume() {

    audio.volume = masterVolume * scoreGain;
}
const seek = $('#score-seek'), volume = $('#score-volume');
const formatTime = t => Number.isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') : '0:00';
function syncScore() {

    const ready = Number.isFinite(audio.duration) && audio.duration > 0 && scoreReady;
    seek.disabled = !ready;
    seek.min = track === 2 ? finaleOffset : 0;
    seek.max = ready ? audio.duration : Math.max(1, Number(seek.min) + 1);
    seek.value = audio.currentTime || 0;
    $('#score-elapsed').textContent = formatTime(audio.currentTime);
    $('#score-duration').textContent = formatTime(audio.duration);
    seek.style.setProperty('--fill', ((Number(seek.value) - Number(seek.min)) / Math.max(1, Number(seek.max) - Number(seek.min)) * 100) + '%');
}
seek.addEventListener('input', () => {

    if (scoreReady)
        audio.currentTime = Number(seek.value);
    syncScore();
});
volume.addEventListener('input', () => {

    masterVolume = Number(volume.value);
    applyScoreVolume();
    volume.style.setProperty('--fill', masterVolume * 100 + '%');
});
['timeupdate', 'loadedmetadata', 'durationchange', 'emptied', 'seeked'].forEach(e => audio.addEventListener(e, syncScore));
function fadeScore() {

    cancelAnimationFrame(fadeFrame);
    const start = performance.now();
    fadeStart = start;
    function step(now) {

        if (track !== 2)
            return;
        scoreGain = Math.min(1, .08 + .92 * (now - start) / 12000);
        applyScoreVolume();
        if (scoreGain < 1)
            fadeFrame = requestAnimationFrame(step);
    }
    fadeFrame = requestAnimationFrame(step);
}
function music() {

    let t = [26, 24, 25].includes(scene) ? 2 : collected.size >= 5 ? 1 : 0;
    if (t === track)
        return;
    cancelAnimationFrame(fadeFrame);
    clearTimeout(scoreDelay);
    scoreReady = false;
    scoreNotBefore = performance.now() + (t === 2 ? 3000 : 0);
    fadeStart = null;
    track = t;
    scoreGain = t === 2 ? .08 : 1;
    applyScoreVolume();
    let token = ++serial;
    audio.pause();
    if (t < 0) {

        $('#track-name').textContent = 'דממה';

        return;

    }
    $('#track-name').textContent = ['Swan Lake — Act II', 'It’s My Time', 'Perfection'][t];
    audio.src = 'Songs/' + songs[t];
    audio.onloadedmetadata = () => {

        if (token !== serial)
            return;
        audio.currentTime = t === 2 ? finaleOffset : 0;
        scoreReady = true;
        syncScore();
        scoreDelay = setTimeout(() => {

            if (token === serial)
                play();
        }, Math.max(0, scoreNotBefore - performance.now()));
    };
    audio.load();
}
audio.ontimeupdate = () => {

    if (track === 2 && audio.duration && audio.currentTime < finaleOffset - 1)
        audio.currentTime = finaleOffset;
};
audio.onplay = () => {

    toggle.textContent = 'Ⅱ השהיית מוזיקה';
    if (track === 2 && fadeStart === null)
        fadeScore();
};
audio.onpause = () => toggle.textContent = '▷ הפעלת מוזיקה';
toggle.onclick = () => {

    if (!enabled || audio.paused) {

        enabled = true;

        play();

        heartbeat();

    }
    else {

        enabled = false;

        audio.pause();

        stopEffects();

    }
};
document.addEventListener('pointerdown', e => {

    if (e.target.closest('.sound'))
        return;
    if (audio.paused)
        play();
    heartbeat();
});
// זמינות החדרים משתנה לפי ההתקדמות, לא לפי סדר איסוף קבוע.
const rooms = [1, 6, 7, 8, 14, 18];
const roomRules = { studio: [1, 0], teacher: [6, 0], vanity: [7, 4], towel: [8, 5], feathers: [14, 5] };
const itemRooms = [1, 1, 6, 8, 6, 7, 14, 18, 18];
function available(i, n) {

    return i >= 0 && !collected.has(i) && itemRooms[i] === n && (i !== 3 || collected.size >= 5) && (i !== 5 || collected.size >= 4) && (i !== 6 || collected.size >= 5) && (i < 7 || collected.size >= 7) && (i !== 8 || collected.has(7));
}
const glitchDone = new Set();
let glitchTimer;
const effects = { wings: new Audio('Songs/wings.mp3'), panic: new Audio('Songs/panic.mp3'), heartbeat: new Audio('Songs/heartbeat.wav') };
function effect(name, volume, limit) {

    if (!enabled)
        return;
    const a = effects[name];
    a.pause();
    a.currentTime = 0;
    a.volume = volume;
    a.play().catch(() => { });
    clearTimeout(a.stopTimer);
    a.stopTimer = setTimeout(() => a.pause(), limit);
}
function stopEffects() {

    Object.values(effects).forEach(a => {

        a.pause();
        clearTimeout(a.stopTimer);
    });
}
function glitch() {

    effect('panic', .32, 1700);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches)
        return;
    const g = $('.game');
    g.classList.remove('mental-glitch');
    void g.offsetWidth;
    g.classList.add('mental-glitch');
    clearTimeout(glitchTimer);
    glitchTimer = setTimeout(() => g.classList.remove('mental-glitch'), 1100);
}
function heartbeat() {

    const a = effects.heartbeat;
    const active = [2, 3, 11, 16].includes(scene) && enabled;
    if (active) {

        a.loop = true;

        a.volume = .38;

        if (a.paused)
            a.play().catch(() => { });

    }
    else {

        a.pause();

        a.currentTime = 0;

    }
}
let hudCollapsed = false;
const hudToggle = $('#hud-toggle');
function updateHud(exploring) {

    if (!exploring || busy)
        hudCollapsed = false;

    const hidden = exploring && hudCollapsed;

    document.body.classList.toggle('hud-collapsed', hidden);

    hudToggle.hidden = !exploring || busy;

    hudToggle.setAttribute('aria-expanded', String(!hidden));

    hudToggle.setAttribute('aria-label', hidden ? 'הצגת ממשק' : 'הסתרת ממשק');

    hudToggle.querySelector('span').textContent = hidden ? '⌃' : '⌄';

    hudToggle.querySelector('small').textContent = hidden ? 'הצגת ממשק' : 'הסתרת ממשק';

    $('#controls').inert = hidden;

}
function toggleHud() {

    if (!rooms.includes(scene) || busy || reacting || ended)
        return;
    hudCollapsed = !hudCollapsed;
    updateHud(true);
}
hudToggle.addEventListener('click', toggleHud);
document.addEventListener('keydown', e => {

    if (e.key.toLowerCase() === 'h' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input,textarea,select,button')) {

        toggleHud();

    }
});
function show(n) {

    clearTimeout(timer);
    scene = n;
    $('#s' + n).checked = true;
    const el = $('.scene-' + n);
    el.classList.remove('phase-0', 'phase-1', 'phase-2', 'phase-3');
    el.classList.add('phase-' + (collected.size >= 7 ? 3 : collected.size >= 5 ? 2 : collected.size >= 2 ? 1 : 0));
    let inv = el.querySelector('.inventory');
    if (inv) {

        inv.querySelector('small').textContent = collected.size + ' / 9';

        inv.querySelector('.mirror-grid').innerHTML = items.map(([name, file], i) => `<div class="slot ${collected.has(i) ? 'filled' : 'empty'}" title="${name}" data-index="${i + 1}">${collected.has(i) ? `<img src="Assets/Props/${file}.webp" alt="${name}">` : ''}<i class="glass-fracture"></i></div>`).join('');

    }
    el.querySelectorAll('.object-glow').forEach(b => {

        let i = items.findIndex(a => a[0] === b.getAttribute('aria-label'));
        b.hidden = !available(i, n) || busy || ended || reacting;
    });
    let exploring = rooms.includes(n) && !reacting && !ended;
    el.classList.toggle('exploring', exploring);
    if (inv)
        inv.hidden = !exploring;
    $('.game').classList.toggle('exploring', exploring);
    updateHud(exploring);
    for (const [id, [target, min]] of Object.entries(roomRules))
        $('#' + id).hidden = !exploring || busy || collected.size >= 7 || collected.size < min || target === n;
    $('#continue').hidden = busy || exploring || n === 27 || n === 26 || n === 24;
    $('#continue').textContent = n === 25 ? 'התחלה מחדש' : 'המשך ›';
    music();
    heartbeat();
    if (n === 27)
        timer = setTimeout(() => show(26), 9000);
    if (n === 26)
        timer = setTimeout(() => show(24), 17500);
    if (n === 24)
        timer = setTimeout(() => show(25), 8500);
}
function returnRoom() {

    reacting = false;
    if (collected.size === 9) {

        ended = true;

        show(27);

    }
    else if (collected.size >= 7) {

        room = 18;

        show(18);

    }
    else
        show(room);
}
function advance() {

    if (busy)
        return;
    if (scene === 25) {

        location.reload();

        return;

    }
    if (scene === 0 && collected.size === 0) {

        show(1);

        return;

    }
    if (queue.length) {

        show(queue.shift());

        return;

    }
    if ([2, 5, 7].includes(collected.size) && !thoughtDone.has(collected.size)) {

        thought();

        return;

    }
    returnRoom();
}
$('#continue').onclick = advance;
for (const [id, n] of Object.entries({ studio: 1, teacher: 6, vanity: 7, towel: 8, feathers: 14 }))
    $('#' + id).onclick = () => {

        if (busy || ended || reacting || queue.length || !rooms.includes(scene) || collected.size >= 7 || collected.size < roomRules[id][1])
            return;
        room = n;
        show(n);
    };
const reactions = [[2, 3], [5], [9], [9], [11], [13], [15, 16, 17], [19], [21, 22, 23]];
const teacherLines = ['תסתכלי על עצמך.', 'הצעדים נכונים. אבל את עדיין סופרת אותם. תני לגוף להוביל.', 'את עסוקה מדי באיך שאת נראית. אני רוצה לראות אותך רוקדת.', 'את עייפה? גם הקהל יהיה עייף. תני לו סיבה להתעורר.', 'אל תסתתרי מאחורי הטכניקה. תני לי משהו אמיתי.', 'את מחזיקה את עצמך חזק מדי. שחררי.', 'אל תחשבי על הידיים. תני להן לעוף.', 'עכשיו תראי לי מי את כשאף אחד לא עוצר אותך.', ''];
const whiteLines = ['את באמת מוכנה?', 'את יודעת את כל הצעדים. אז למה את עדיין מפחדת?', 'את מתקנת כל פרט קטן. ומה אם הבעיה היא את?', 'את יכולה לנוח. מישהי אחרת תשמח לתפוס את מקומך.', 'אם תסתירי עוד קצת, אולי אף אחד לא יראה כמה את מפחדת.', 'את מרגישה את זה? עוד קצת ולא תצטרכי להיות את.', 'למה את מסתכלת על הידיים? הן כבר יודעות מה לעשות.', 'איזה יופי. אפילו אני כבר לא מזהה אותך.', ''];
let ctx;
function sfx() {

    if (!enabled)
        return;
    try {

        ctx ??= new (window.AudioContext || window.webkitAudioContext)();

        ctx.resume();

        let t = ctx.currentTime;

        let b = ctx.createBuffer(1, ctx.sampleRate * .7, ctx.sampleRate), d = b.getChannelData(0);

        for (let i = 0; i < d.length; i++)
            d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / d.length) ** 2 * (.5 + .5 * Math.sin(i / ctx.sampleRate * 45));

        let src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();

        src.buffer = b;

        f.type = 'lowpass';

        f.frequency.value = 1300;

        g.gain.value = .16;

        src.connect(f).connect(g).connect(ctx.destination); /* recorded wings replace synthetic noise */

        [880, 1320, 1760].forEach((hz, i) => {

            let o = ctx.createOscillator(), v = ctx.createGain();
            o.type = 'sine';
            o.frequency.value = hz;
            v.gain.setValueAtTime(.035, t + .12 * i);
            v.gain.exponentialRampToValueAtTime(.001, t + .65 + .12 * i);
            o.connect(v).connect(ctx.destination);
            o.start(t + .12 * i);
            o.stop(t + .7 + .12 * i);
        });

    }
    catch (e) { }
}
function collect(i) {

    if (busy || ended || reacting || queue.length || !available(i, scene))
        return;
    busy = true;
    document.body.classList.add('pickup-active');
    collected.add(i);
    room = scene;
    show(scene);
    let p = $('#pickup');
    $('#pickup-name').textContent = items[i][0];
    p.hidden = false;
    $('.game').classList.add('collect-blur');
    effect('wings', .38, 2600);
    sfx();
    setTimeout(() => {

        p.hidden = true;
        $('.game').classList.remove('collect-blur');
        busy = false;
        if ([3, 5, 7].includes(collected.size) && !glitchDone.has(collected.size)) {

            glitchDone.add(collected.size);

            glitch();

        }
        let r = reactions[i].slice().filter(n => collected.has(0) || ![2, 3, 11, 16].includes(n));
        if (i > 0 && i < 8) {

            let a = collected.size >= 6 ? 13 : 0, b = collected.size >= 5 ? 11 : 3;

            for (const [n, who, line] of [[a, 'המורה', teacherLines[i]], [b, 'הברבור הלבן', whiteLines[i]]]) {

                let d = $('.scene-' + n + ' .dialogue');

                if (d) {

                    d.querySelector('small').textContent = who;

                    d.querySelector('p').textContent = line;

                }

            }

            r.push(a);

            if (collected.has(0))
                r.push(b);

        }
        reacting = true;
        queue = r;
        show(queue.shift());
        document.body.classList.remove('pickup-active');
    }, 2600);
}
$$('.object-glow').forEach(b => b.onclick = () => collect(items.findIndex(a => a[0] === b.getAttribute('aria-label'))));
const thoughts = { 2: ['אני יודעת את הצעדים.', 'למה אני עדיין מפחדת?', 'רק עוד חזרה אחת.'], 5: ['שוב.', 'היא מסתכלת עליי.', 'היא רואה כל טעות.', 'אל תעצרי.', 'מי אני?', 'אין זמן', 'תנשמי', 'יותר מהר', 'אסור שיחליפו אותי', 'זוזי!'], 7: ['מושלם', 'שוב שוב שוב', 'אין לי קול', 'הידיים שלי?', 'אל תסתכלי', 'אני הברבור', 'אני לא אני', 'אין דרך חזרה', 'שקט', 'רק עוד פעם', 'לא מספיק', 'תמשיכי', 'איפה אני', 'אסור לעצור', 'תסתכלי עליי', 'אני לא מרגישה', 'עוד', 'עוד', 'עוד'] };
const random = (a, b) => a + Math.random() * (b - a);
// Hand-drawn graphite glyphs shared by all inner thoughts.
const diaryGlyphs = { "א": "M4 5 Q15 17 27 34 M25 5 Q27 15 17 20 M12 15 Q4 23 5 34", "ב": "M4 5 Q24 1 25 10 L25 32 M2 33 Q17 30 30 33", "ג": "M18 4 Q22 15 18 25 L25 34 M18 24 L4 33", "ד": "M3 5 Q16 2 29 5 M23 5 Q20 18 22 34", "ה": "M3 5 Q15 2 27 5 L27 34 M5 17 L4 34", "ו": "M13 4 Q18 7 16 34", "ז": "M5 5 Q15 2 26 5 M16 5 Q11 18 15 34", "ח": "M4 34 L5 6 Q16 2 26 6 L27 34", "ט": "M4 5 L5 23 Q7 35 18 33 Q29 30 27 12 Q25 3 18 6 L15 15", "י": "M13 4 Q19 6 16 16", "כ": "M4 5 Q27 0 27 18 Q27 35 4 33", "ך": "M4 5 Q16 2 26 6 L25 45", "ל": "M10 -8 L10 5 Q23 1 27 8 Q26 22 10 34", "מ": "M3 5 L10 15 M4 34 Q10 5 20 5 Q30 5 27 33 L17 33", "ם": "M4 5 Q17 2 27 5 L27 33 L4 33 Z", "נ": "M17 4 Q24 8 22 30 L5 33", "ן": "M15 4 Q20 7 17 45", "ס": "M6 5 Q28 0 28 19 Q28 35 15 34 Q2 34 3 19 Q3 9 6 5", "ע": "M5 5 Q7 22 17 28 M27 5 Q28 25 17 30 L3 35", "פ": "M4 5 Q27 0 27 18 L27 33 L4 33 M5 5 L5 18 Q12 23 16 15", "ף": "M4 5 Q27 1 27 12 L27 45 M5 5 L5 18 Q12 22 16 15", "צ": "M4 5 Q7 18 23 31 L4 33 M27 5 Q25 17 16 20", "ץ": "M4 5 Q8 20 22 25 L22 45 M27 5 Q26 16 17 20", "ק": "M3 5 L28 5 Q27 19 19 29 M6 16 L5 45", "ר": "M3 5 Q25 0 26 12 L26 34", "ש": "M3 5 L5 23 Q7 35 18 33 Q30 31 28 5 M16 5 Q19 20 9 27", "ת": "M3 5 L27 5 L27 34 M9 5 L9 28 Q8 35 1 32", ".": "M15 32 L16 33", "?": "M5 8 Q8 0 20 4 Q32 12 18 20 L15 25 M15 33 L16 34", "!": "M15 4 L15 24 M15 33 L16 34" };
function diaryArt(text) {

    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');

    const chars = Array.from(text), width = chars.reduce((n, c) => n + (c === ' ' ? 15 : 34), 0);

    svg.setAttribute('viewBox', `-3 -13 ${width + 6} 65`);

    svg.setAttribute('aria-hidden', 'true');

    svg.classList.add('diary-graphite');

    let x = width;

    chars.forEach(c => {

        x -= c === ' ' ? 15 : 34;

        if (!diaryGlyphs[c])
            return;

        const g = document.createElementNS(ns, 'g');

        g.setAttribute('transform', `translate(${x} ${random(-1.7, 1.7)}) rotate(${random(-5, 5)} 15 20)`);

        for (const [w, op, cls] of [[4.8, .19, 'diary-smudge'], [1.9, .93, 'diary-stroke'], [.65, .55, 'diary-trace']]) {

            const p = document.createElementNS(ns, 'path');

            p.setAttribute('d', diaryGlyphs[c]);

            p.setAttribute('stroke-width', w);

            p.setAttribute('opacity', op);

            p.setAttribute('class', cls);

            g.append(p);

        }

        svg.append(g);

    });

    return svg;

}
let commandTimer;
function thought() {

    let n = collected.size;
    thoughtDone.add(n);
    busy = true;
    let p = $('#thoughts');
    p.dataset.level = n;
    p.hidden = false;
    const lines = $('#thought-lines');
    lines.replaceChildren();
    const list = thoughts[n];
    const cols = n === 7 ? 5 : n === 5 ? 4 : 3;
    const rows = Math.ceil(list.length / cols);
    list.forEach((t, i) => {

        const el = document.createElement('span');
        el.textContent = t;
        const command = t === 'זוזי!';
        if (command) {

            el.className = 'command';

            el.hidden = true;

            el.replaceChildren(document.querySelector('#command-art').content.cloneNode(true));

            el.setAttribute('aria-label', t);

        }
        else {

            el.className = 'diary-thought';

            el.setAttribute('aria-label', t);

            el.replaceChildren(diaryArt(t));

        }
        let x = (i % cols + .5) * 100 / cols + random(-5, 5), y = (Math.floor(i / cols) + .5) * 78 / rows + 7 + random(-5, 5);
        if (n === 2)
            y = random(25, 70);
        const vars = { '--x': x + '%', '--y': y + '%', '--rot': random(-18, 18) + 'deg', '--delay': (command ? 2.4 : random(.1, n === 7 ? 5 : 2.1)) + 's', '--size': random(n === 7 ? 2 : 1.8, n === 7 ? 5.4 : 3.8) + 'vw', '--duration': random(.7, 1.8) + 's', '--alpha': random(.35, .85) };
        Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
        lines.append(el);
    });
    if (n === 5)
        commandTimer = setTimeout(() => {

            const c = lines.querySelector('.command');
            if (p.hidden || !c)
                return;
            c.hidden = false;
        }, 2400);
    timer = setTimeout(closeThought, n === 7 ? 9500 : n === 5 ? 7500 : 5000);
}
function closeThought() {

    if ($('#thoughts').hidden)
        return;
    clearTimeout(timer);
    clearTimeout(commandTimer);
    $('#thoughts').classList.remove('command-rupture');
    $('#thoughts').hidden = true;
    busy = false;
    returnRoom();
}
$('#thought-next').onclick = closeThought;
$('.feather-field').innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="--x:${random(-5, 100)}%;--d:${random(0, .65)}s;--rot:${random(-170, 170)}deg;--w:${random(45, 125)}px;--drift:${random(-180, 180)}px"></i>`).join('');
show(0);
