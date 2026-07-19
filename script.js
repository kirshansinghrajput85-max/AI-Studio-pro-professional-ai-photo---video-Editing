


// ============================================
// ReelForge — AI Studio Pro — script.js
// Sab interactivity yahan handle hoti hai
// ============================================

document.addEventListener('DOMContentLoaded', () => {

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // -------------------------------
  // TOAST (replaces alert() everywhere)
  // -------------------------------
  const toastHost = $('#toastHost');
  function toast(msg) {
    if (!toastHost) return;
    const el = document.createElement('div');
    el.className = 'toast panel-alt border rounded-lg px-4 py-2 text-xs font-medium shadow-lg pointer-events-none';
    el.style.borderColor = 'var(--accent)';
    el.textContent = msg;
    toastHost.appendChild(el);
    setTimeout(() => el.remove(), 2000);
  }

  // -------------------------------
  // 1) SIDEBAR TOGGLE (mobile menu)
  // -------------------------------
  const menuBtn = $('#menuBtn');
  const closeSidebarBtn = $('#closeSidebarBtn');
  const sidebar = $('#sidebar');
  const sidebarOverlay = $('#sidebarOverlay');

  function openSidebar() {
    sidebar.classList.remove('-translate-x-full');
    sidebarOverlay?.classList.remove('hidden');
  }
  function closeSidebar() {
    sidebar.classList.add('-translate-x-full');
    sidebarOverlay?.classList.add('hidden');
  }
  menuBtn?.addEventListener('click', openSidebar);
  closeSidebarBtn?.addEventListener('click', closeSidebar);
  sidebarOverlay?.addEventListener('click', closeSidebar);

  // -------------------------------
  // 2) THEME TOGGLE (dark / light)
  // -------------------------------
  const themeBtn = $('#themeBtn');
  let isDark = true;
  themeBtn?.addEventListener('click', () => {
    isDark = !isDark;
    document.documentElement.style.filter = isDark ? '' : 'invert(1) hue-rotate(180deg)';
    themeBtn.textContent = isDark ? '🌙' : '☀️';
  });

  // -------------------------------
  // 3) TABS
  // -------------------------------
  const tabBtns = $$('.tab-btn');
  const tabPanels = ['assistant', 'text', 'captions', 'audio', 'fx', 'inspector'];
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.classList.add('text-[color:var(--text-muted)]');
      });
      btn.classList.add('active');
      btn.classList.remove('text-[color:var(--text-muted)]');

      tabPanels.forEach(name => $('#panel-' + name)?.classList.add('hidden'));
      $('#panel-' + btn.dataset.tab)?.classList.remove('hidden');
    });
  });
  function switchToTab(name) { $(`[data-tab="${name}"]`)?.click(); }

  // -------------------------------
  // 4) NEW PROJECT MODAL
  // -------------------------------
  const newProjectBtn = $('#newProjectBtn');
  const projectModal = $('#projectModal');
  const closeModalBtn = $('#closeModal');
  const browseBtn = $('#browseBtn');
  const videoInput = $('#videoInput');
  const fileNameEl = $('#fileName');
  const createProjectBtn = $('#createProjectBtn');

  function openModal(modal) { modal.classList.remove('hidden'); modal.classList.add('flex'); }
  function closeModalFn(modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); }

  newProjectBtn?.addEventListener('click', () => openModal(projectModal));
  closeModalBtn?.addEventListener('click', () => closeModalFn(projectModal));
  projectModal?.addEventListener('click', (e) => { if (e.target === projectModal) closeModalFn(projectModal); });
  browseBtn?.addEventListener('click', () => videoInput.click());

  let selectedFile = null;
  videoInput?.addEventListener('change', () => {
    if (videoInput.files.length > 0) {
      selectedFile = videoInput.files[0];
      fileNameEl.textContent = selectedFile.name;
    }
  });

  const dropZone = projectModal?.querySelector('.border-dashed');
  dropZone?.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--accent)'; });
  dropZone?.addEventListener('dragleave', () => { dropZone.style.borderColor = 'var(--border)'; });
  dropZone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.style.borderColor = 'var(--border)';
    if (e.dataTransfer.files.length > 0) {
      selectedFile = e.dataTransfer.files[0];
      fileNameEl.textContent = selectedFile.name;
    }
  });

  const videoPreview = $('#videoPreview');
  const videoInfo = $('#videoInfo');

  createProjectBtn?.addEventListener('click', () => {
    if (selectedFile) {
      const url = URL.createObjectURL(selectedFile);
      videoPreview.src = url;
      videoPreview.classList.remove('hidden');
      videoInfo.classList.add('hidden');
      toast('Project created with ' + selectedFile.name);
    } else {
      toast('Project created');
    }
    closeModalFn(projectModal);
  });

  // -------------------------------
  // 4b) LIVE EFFECTS
  // -------------------------------
  const brightness = $('#brightness'), contrast = $('#contrast'), saturation = $('#saturation');
  const brightnessVal = $('#brightnessVal'), contrastVal = $('#contrastVal'), saturationVal = $('#saturationVal');

  function applyEffects() {
    videoPreview.style.filter = `brightness(${brightness.value}%) contrast(${contrast.value}%) saturate(${saturation.value}%)`;
    brightnessVal.textContent = brightness.value + '%';
    contrastVal.textContent = contrast.value + '%';
    saturationVal.textContent = saturation.value + '%';
  }
  [brightness, contrast, saturation].forEach(el => el?.addEventListener('input', applyEffects));

  // -------------------------------
  // 5) TIMELINE — select / drag / trim / snap / delete / duplicate / undo / redo
  //    Uses Pointer Events so it works with mouse AND touch (mobile).
  // -------------------------------
  const timeline = $('#timeline');
  const snapLine = $('#snapLine');
  const SNAP_THRESHOLD = 10;
  const MIN_WIDTH = 40;

  let selectedClip = null;
  let undoStack = [];
  let redoStack = [];

  function getClips() {
    return Array.from(timeline.children).filter(el => el.id !== 'playhead' && el.id !== 'snapLine');
  }

  const inspectorEmpty = $('#inspectorEmpty');
  const inspectorFields = $('#inspectorFields');
  const inspectorClipName = $('#inspectorClipName');
  const opacitySlider = $('#opacitySlider'), volumeSlider = $('#volumeSlider'), speedSlider = $('#speedSlider');
  const opacityVal = $('#opacityVal'), volumeVal = $('#volumeVal'), speedVal = $('#speedVal');

  function selectClip(clip) {
    getClips().forEach(c => c.classList.remove('selected'));
    clip.classList.add('selected');
    selectedClip = clip;

    inspectorEmpty?.classList.add('hidden');
    inspectorFields?.classList.remove('hidden');
    const nameSpan = clip.querySelector('span');
    inspectorClipName.textContent = clip.dataset.name || (nameSpan ? nameSpan.textContent : 'Clip');

    opacitySlider.value = clip.dataset.opacity || 100;
    volumeSlider.value = clip.dataset.volume || 100;
    speedSlider.value = clip.dataset.speed || 100;
    opacityVal.textContent = opacitySlider.value + '%';
    volumeVal.textContent = volumeSlider.value + '%';
    speedVal.textContent = (speedSlider.value / 100).toFixed(1) + '×';

    switchToTab('inspector');
  }

  opacitySlider?.addEventListener('input', () => {
    if (!selectedClip) return;
    selectedClip.dataset.opacity = opacitySlider.value;
    selectedClip.style.opacity = opacitySlider.value / 100;
    opacityVal.textContent = opacitySlider.value + '%';
  });
  volumeSlider?.addEventListener('input', () => {
    if (!selectedClip) return;
    selectedClip.dataset.volume = volumeSlider.value;
    volumeVal.textContent = volumeSlider.value + '%';
  });
  speedSlider?.addEventListener('input', () => {
    if (!selectedClip) return;
    selectedClip.dataset.speed = speedSlider.value;
    speedVal.textContent = (speedSlider.value / 100).toFixed(1) + '×';
  });

  // --- single shared drag/trim state (instead of one listener per clip) ---
  let dragState = null;   // { clip, startX, startLeft }
  let trimState = null;   // { clip, mode, startX, startLeft, startWidth }

  function ensureTrimHandles(clip) {
    if (clip.querySelector('.trim-handle')) return;
    const left = document.createElement('div');
    left.className = 'trim-handle trim-handle-left';
    const right = document.createElement('div');
    right.className = 'trim-handle trim-handle-right';
    clip.appendChild(left);
    clip.appendChild(right);

    left.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      selectClip(clip);
      trimState = { clip, mode: 'left', startX: e.clientX, startLeft: parseInt(clip.style.left) || 0, startWidth: clip.offsetWidth };
    });
    right.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      selectClip(clip);
      trimState = { clip, mode: 'right', startX: e.clientX, startLeft: parseInt(clip.style.left) || 0, startWidth: clip.offsetWidth };
    });
  }

  // Fixed row offsets — guarantees a clip can never visually drift into
  // another track's lane, even if its class list ever gets corrupted.
  const TRACK_TOP = { V1: 8, A1: 68, A2: 132 };

  function lockToTrack(clip) {
    const track = clip.dataset.track;
    if (track && TRACK_TOP[track] !== undefined) {
      clip.style.position = 'absolute';
      clip.style.top = TRACK_TOP[track] + 'px';
    }
  }

  function makeClipInteractive(clip) {
    clip.style.position = clip.style.position || 'absolute';
    lockToTrack(clip);
    ensureTrimHandles(clip);

    clip.addEventListener('pointerdown', (e) => {
      if (e.target.classList.contains('trim-handle')) return;
      selectClip(clip);
      dragState = { clip, startX: e.clientX, startLeft: parseInt(clip.style.left) || clip.offsetLeft };
      clip.style.cursor = 'grabbing';
    });
  }

  document.addEventListener('pointermove', (e) => {
    if (dragState) {
      const { clip, startX, startLeft } = dragState;
      const delta = e.clientX - startX;
      const width = clip.offsetWidth;
      const maxLeft = Math.max(0, timeline.clientWidth - width);
      let newLeft = Math.min(maxLeft, Math.max(0, startLeft + delta));

      let snapped = false;
      getClips().forEach(other => {
        if (other === clip) return;
        const otherLeft = parseInt(other.style.left) || other.offsetLeft;
        const otherRight = otherLeft + other.offsetWidth;
        if (Math.abs(newLeft - otherRight) < SNAP_THRESHOLD) {
          newLeft = otherRight; snapLine.style.left = otherRight + 'px'; snapped = true;
        } else if (Math.abs((newLeft + width) - otherLeft) < SNAP_THRESHOLD) {
          newLeft = otherLeft - width; snapLine.style.left = otherLeft + 'px'; snapped = true;
        }
      });
      snapLine.style.display = snapped ? 'block' : 'none';
      clip.style.left = newLeft + 'px';
    }

    if (trimState) {
      const { clip, mode, startX, startLeft, startWidth } = trimState;
      const delta = e.clientX - startX;
      if (mode === 'left') {
        const newWidth = Math.max(MIN_WIDTH, startWidth - delta);
        clip.style.left = (startLeft + (startWidth - newWidth)) + 'px';
        clip.style.width = newWidth + 'px';
      } else {
        clip.style.width = Math.max(MIN_WIDTH, startWidth + delta) + 'px';
      }
    }
  });

  document.addEventListener('pointerup', () => {
    if (dragState) { dragState.clip.style.cursor = 'grab'; dragState = null; }
    trimState = null;
    snapLine.style.display = 'none';
  });

  getClips().forEach(makeClipInteractive);

  $('#deleteClip')?.addEventListener('click', () => {
    if (!selectedClip) { toast('Pehle koi clip select karo'); return; }
    undoStack.push({ action: 'delete', el: selectedClip, parent: timeline, nextSibling: selectedClip.nextSibling });
    redoStack = [];
    selectedClip.remove();
    selectedClip = null;
    inspectorFields?.classList.add('hidden');
    inspectorEmpty?.classList.remove('hidden');
    toast('Clip deleted');
  });

  $('#duplicateClip')?.addEventListener('click', () => {
    if (!selectedClip) { toast('Pehle koi clip select karo'); return; }
    const clone = selectedClip.cloneNode(true);
    const currentLeft = parseInt(selectedClip.style.left) || selectedClip.offsetLeft;
    clone.style.left = (currentLeft + 30) + 'px';
    timeline.appendChild(clone);
    makeClipInteractive(clone);
    undoStack.push({ action: 'add', el: clone, parent: timeline });
    redoStack = [];
    selectClip(clone);
    toast('Clip duplicated');
  });

  $('#undoBtn')?.addEventListener('click', () => {
    const last = undoStack.pop();
    if (!last) { toast('Nothing to undo'); return; }
    if (last.action === 'delete') {
      if (last.nextSibling) last.parent.insertBefore(last.el, last.nextSibling);
      else last.parent.appendChild(last.el);
      makeClipInteractive(last.el);
      redoStack.push({ action: 'delete', el: last.el, parent: last.parent, nextSibling: last.nextSibling });
    } else if (last.action === 'add') {
      last.el.remove();
      redoStack.push({ action: 'add', el: last.el, parent: last.parent });
    }
    toast('Undo');
  });

  $('#redoBtn')?.addEventListener('click', () => {
    const next = redoStack.pop();
    if (!next) { toast('Nothing to redo'); return; }
    if (next.action === 'delete') {
      next.el.remove();
      undoStack.push({ action: 'delete', el: next.el, parent: next.parent, nextSibling: next.nextSibling });
    } else if (next.action === 'add') {
      next.parent.appendChild(next.el);
      makeClipInteractive(next.el);
      undoStack.push({ action: 'add', el: next.el, parent: next.parent });
    }
    toast('Redo');
  });

  $('#splitBtn')?.addEventListener('click', () => {
    if (!selectedClip) { toast('Pehle koi clip select karo'); return; }
    toast('Clip split at playhead');
  });

  $('#addTrackBtn')?.addEventListener('click', () => toast('New track added'));

  // -------------------------------
  // 6) ZOOM SLIDER
  // -------------------------------
  const zoomSlider = $('#zoomSlider');
  const timelineWrap = $('#timelineWrap');
  zoomSlider?.addEventListener('input', () => {
    timelineWrap.style.transform = `scaleX(${zoomSlider.value})`;
    timelineWrap.style.transformOrigin = 'left top';
  });

  // -------------------------------
  // 7) PLAY / PAUSE / SEEK
  // -------------------------------
  const playhead = $('#playhead');
  const playBtn = $('#playBtn'), pauseBtn = $('#pauseBtn');
  const timecodeDisplay = $('#timecodeDisplay');
  const seekBar = $('#seekBar');
  const aiStatus = $('#aiStatus');
  let playInterval = null;
  let frame = 0;

  function formatTimecode(totalFrames) {
    const fps = 30;
    const totalSeconds = Math.floor(totalFrames / fps);
    const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
    const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
    const s = String(totalSeconds % 60).padStart(2, '0');
    const f = String(totalFrames % fps).padStart(2, '0');
    return `${h}:${m}:${s}:${f}`;
  }

  playBtn?.addEventListener('click', () => {
    if (playInterval) return;
    if (aiStatus) aiStatus.textContent = 'Playing';
    let pos = parseInt(playhead.style.left) || 0;
    playInterval = setInterval(() => {
      pos += 4; frame += 4;
      if (pos > 1080) { pos = 0; frame = 0; }
      playhead.style.left = pos + 'px';
      timecodeDisplay.textContent = formatTimecode(frame);
      seekBar.value = Math.min(100, Math.round((pos / 1080) * 100));
    }, 100);
  });

  pauseBtn?.addEventListener('click', () => {
    clearInterval(playInterval);
    playInterval = null;
    if (aiStatus) aiStatus.textContent = 'Idle';
  });

  seekBar?.addEventListener('input', () => {
    const pos = Math.round((seekBar.value / 100) * 1080);
    playhead.style.left = pos + 'px';
    frame = Math.round((seekBar.value / 100) * 1800);
    timecodeDisplay.textContent = formatTimecode(frame);
  });

  // -------------------------------
  // 7b) KEYBOARD SHORTCUTS
  // -------------------------------
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Space') {
      e.preventDefault();
      playInterval ? pauseBtn.click() : playBtn.click();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      $('#deleteClip')?.click();
    } else if (e.ctrlKey && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      $('#undoBtn')?.click();
    } else if (e.ctrlKey && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      $('#redoBtn')?.click();
    }
  });

  // -------------------------------
  // 8) AI AUTO CUT (simulated)
  // -------------------------------
  $('#aiCut')?.addEventListener('click', () => {
    if (!aiStatus) return;
    aiStatus.textContent = 'Analyzing…';
    aiStatus.classList.add('animate-pulse');
    toast('AI is analyzing your footage…');
    setTimeout(() => {
      aiStatus.textContent = 'Idle';
      aiStatus.classList.remove('animate-pulse');
      toast('Auto cut applied — 3 silences removed');
    }, 1800);
  });

  // -------------------------------
  // 9) EXPORT MODAL
  // -------------------------------
  const exportBtn = $('#exportBtn');
  const exportModal = $('#exportModal');
  const closeExportModal = $('#closeExportModal');
  const startExportBtn = $('#startExportBtn');
  const exportQuality = $('#exportQuality');
  const exportQualityVal = $('#exportQualityVal');
  const exportProgressWrap = $('#exportProgressWrap');
  const exportProgressBar = $('#exportProgressBar');
  const exportPercent = $('#exportPercent');
  const exportStage = $('#exportStage');

  const qualityLabels = { 1: 'Draft', 2: 'High', 3: 'Best' };
  exportQuality?.addEventListener('input', () => { exportQualityVal.textContent = qualityLabels[exportQuality.value]; });

  exportBtn?.addEventListener('click', () => openModal(exportModal));
  closeExportModal?.addEventListener('click', () => closeModalFn(exportModal));
  exportModal?.addEventListener('click', (e) => { if (e.target === exportModal) closeModalFn(exportModal); });

  const stages = ['Preparing timeline…', 'Rendering frames…', 'Encoding audio…', 'Finalizing file…'];

  startExportBtn?.addEventListener('click', () => {
    exportProgressWrap.classList.remove('hidden');
    startExportBtn.disabled = true;
    startExportBtn.textContent = 'Exporting…';

    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 8 + 4;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        exportStage.textContent = 'Done';
        startExportBtn.disabled = false;
        startExportBtn.textContent = 'Start export';
        toast('Export complete');
      } else {
        const stageIndex = Math.min(stages.length - 1, Math.floor((progress / 100) * stages.length));
        exportStage.textContent = stages[stageIndex];
      }
      exportProgressBar.style.width = progress + '%';
      exportPercent.textContent = Math.round(progress) + '%';
    }, 350);
  });

  // -------------------------------
  // 10) TEXT TOOL TAB
  // -------------------------------
  const fontSize = $('#fontSize'), fontSizeVal = $('#fontSizeVal');
  fontSize?.addEventListener('input', () => { fontSizeVal.textContent = fontSize.value; });
  $('#addTextLayerBtn')?.addEventListener('click', () => {
    const val = $('#textInput')?.value.trim();
    toast(val ? `Text layer "${val}" added` : 'Text layer added');
  });

  // -------------------------------
  // 11) AI SUGGESTIONS + TOOL CHIPS (Captions / Audio / Effects tabs)
  // -------------------------------
  $$('.apply-suggestion').forEach(btn => btn.addEventListener('click', () => toast('Applied')));
  $$('.tool-chip').forEach(chip => chip.addEventListener('click', () => toast(chip.textContent.trim().replace(/\s+/g, ' ') + ' applied')));

  console.log('ReelForge editor ready.');
});



// STEP 19 COMPLETE

const mediaBin = document.getElementById("mediaBin");
const videoInput = document.getElementById("videoInput");
const browseBtn = document.getElementById("browseBtn");
const fileName = document.getElementById("fileName");
const videoPreview = document.getElementById("videoPreview");
const videoInfo = document.getElementById("videoInfo");
const timeline = document.getElementById("timeline");

let selectedMedia = null;

browseBtn.addEventListener("click", function(){

videoInput.click();

});

videoInput.addEventListener("change", function(){

const file = this.files[0];

if(!file) return;

fileName.textContent = file.name;

const url = URL.createObjectURL(file);

const media = document.createElement("div");

media.className = "media-item";

media.innerHTML = `🎬 ${file.name}`;

media.dataset.url = url;

media.dataset.name = file.name;

mediaBin.appendChild(media);

media.addEventListener("click", function(){

document.querySelectorAll(".media-item").forEach(function(item){

item.classList.remove("media-selected");

});

this.classList.add("media-selected");

selectedMedia = this;

videoPreview.src = this.dataset.url;

videoPreview.classList.remove("hidden");

videoInfo.style.display = "none";

videoPreview.load();

});

});

// ============================
// STEP 20
// UNDO REDO DELETE DUPLICATE
// SPLIT TOOL
// SHORTCUTS
// ============================

const deleteClipBtn =
document.getElementById("deleteClip");

const duplicateClipBtn =
document.getElementById("duplicateClip");

const splitBtn =
document.getElementById("splitBtn");

const undoBtn =
document.getElementById("undoBtn");

const redoBtn =
document.getElementById("redoBtn");

const playBtn =
document.getElementById("playBtn");

const pauseBtn =
document.getElementById("pauseBtn");

let selectedClip = null;

let history = [];

let redoHistory = [];



document.querySelectorAll(".clip")

.forEach(function(clip){

activateClip(clip);

});



function activateClip(clip){

clip.addEventListener(

"click",

function(){

document

.querySelectorAll(".clip")

.forEach(function(item){

item.classList.remove(

"selected"

);

});

clip.classList.add(

"selected"

);

selectedClip = clip;

});

}



function saveHistory(){

history.push(

timeline.innerHTML

);

if(history.length > 30){

history.shift();

}

}



deleteClipBtn.addEventListener(

"click",

function(){

if(!selectedClip)

return;

saveHistory();

selectedClip.remove();

selectedClip = null;

});




duplicateClipBtn

.addEventListener(

"click",

function(){

if(!selectedClip)

return;

saveHistory();

const copy =

selectedClip.cloneNode(

true

);

copy.style.left =

selectedClip.offsetLeft +

40 +

"px";

timeline.appendChild(

copy

);

activateClip(copy);

makeDraggable(copy);

});





splitBtn.addEventListener(

"click",

function(){

if(!selectedClip)

return;

saveHistory();

const clip1 =

selectedClip.cloneNode(

true

);

const clip2 =

selectedClip.cloneNode(

true

);

const width =

selectedClip.offsetWidth;

const half =

width / 2;

clip1.style.width =

half +

"px";

clip2.style.width =

half +

"px";

clip2.style.left =

selectedClip.offsetLeft +

half +

"px";

timeline.appendChild(

clip1

);

timeline.appendChild(

clip2

);

activateClip(

clip1

);

activateClip(

clip2

);

makeDraggable(

clip1

);

makeDraggable(

clip2

);

selectedClip.remove();

selectedClip = null;

});





undoBtn.addEventListener(

"click",

function(){

if(history.length===0)

return;

redoHistory.push(

timeline.innerHTML

);

timeline.innerHTML =

history.pop();

reloadClips();

});






redoBtn.addEventListener(

"click",

function(){

if(

redoHistory.length===0

)

return;

history.push(

timeline.innerHTML

);

timeline.innerHTML =

redoHistory.pop();

reloadClips();

});






function reloadClips(){

document

.querySelectorAll(

".clip"

)

.forEach(function(

clip

){

activateClip(

clip

);

makeDraggable(

clip

);

});

}







document.addEventListener(

"keydown",

function(e){

if(

e.code==="Delete"

){

if(selectedClip){

saveHistory();

selectedClip.remove();

selectedClip = null;

}

}

});






document.addEventListener(

"keydown",

function(e){

if(

e.ctrlKey &&

e.key==="z"

){

e.preventDefault();

undoBtn.click();

}

});






document.addEventListener(

"keydown",

function(e){

if(

e.ctrlKey &&

e.key==="y"

){

e.preventDefault();

redoBtn.click();

}

});







document.addEventListener(

"keydown",

function(e){

if(

e.code==="Space"

){

e.preventDefault();

togglePlay();

}

});








playBtn.addEventListener(

"click",

function(){

videoPreview.play();

});





pauseBtn.addEventListener(

"click",

function(){

videoPreview.pause();

});







function togglePlay(){

if(

videoPreview.paused

){

videoPreview.play();

}

else{

videoPreview.pause();

}

}








videoPreview.addEventListener(

"timeupdate",

function(){

const progress =

(videoPreview.currentTime

/

videoPreview.duration)

*100;

seekBar.value =

progress;

});






seekBar.addEventListener(

"input",

function(){

const seek =

(this.value/100)

*

videoPreview.duration;

videoPreview.currentTime =

seek;

});







videoPreview.addEventListener(

"ended",

function(){

seekBar.value = 0;

});







console.log(

"STEP 20 LOADED"

);

// ====================================
// STEP 21
// TEXT LAYER ENGINE
// ====================================

const addTextBtn =
document.getElementById(
"addTextBtn"
);

const preview =
document.querySelector(
".aspect-video"
);

let activeText = null;



addTextBtn.addEventListener(

"click",

function(){

createTextLayer();

}

);



function createTextLayer(){

const text =

document.createElement(

"div"

);

text.className =

"text-layer";

text.contentEditable =

true;

text.innerText =

"New Text";

text.style.position =

"absolute";

text.style.left =

"120px";

text.style.top =

"120px";

text.style.color =

"#ffffff";

text.style.fontSize =

"40px";

text.style.fontWeight =

"700";

text.style.cursor =

"move";

text.style.padding =

"5px";

text.style.zIndex =

"500";

preview.appendChild(

text

);

activeText = text;

enableTextDrag(

text

);

selectText(

text

);

addTextClip();

}



function selectText(

text

){

document

.querySelectorAll(

".text-layer"

)

.forEach(

item=>{

item.style.outline =

"none";

}

);

text.style.outline =

"2px solid cyan";

activeText = text;

}



function enableTextDrag(

text

){

let dragging = false;

let offsetX = 0;

let offsetY = 0;



text.addEventListener(

"mousedown",

function(e){

dragging = true;

offsetX =

e.clientX -

text.offsetLeft;

offsetY =

e.clientY -

text.offsetTop;

selectText(

text

);

}

);



document.addEventListener(

"mousemove",

function(e){

if(

!dragging

)

return;

text.style.left =

e.clientX -

offsetX +

"px";

text.style.top =

e.clientY -

offsetY +

"px";

}

);



document.addEventListener(

"mouseup",

function(){

dragging = false;

}

);

}



function addTextClip(){

const clip =

document.createElement(

"div"

);

clip.className =

`clip absolute
top-2
rounded-md
p-3
w-40
h-12
cursor-grab
text-sm
font-medium
flex
items-center
gap-2`;

clip.style.background =

"#FF7A45";

clip.style.left =

"850px";

clip.innerHTML =

`🔤 Text Layer`;

timeline.appendChild(

clip

);

makeDraggable(

clip

);

}



document.addEventListener(

"keydown",

function(e){

if(

e.key==="Delete"

&&

activeText

){

activeText.remove();

activeText = null;

}

}

);




function duplicateText(){

if(

!activeText

)

return;

const copy =

activeText.cloneNode(

true

);

copy.style.left =

activeText.offsetLeft +

30 +

"px";

copy.style.top =

activeText.offsetTop +

30 +

"px";

preview.appendChild(

copy

);

enableTextDrag(

copy

);

}



function increaseFont(){

if(

!activeText

)

return;

const size =

parseInt(

window

.getComputedStyle(

activeText

)

.fontSize

);

activeText.style.fontSize =

size + 5 +

"px";

}



function decreaseFont(){

if(

!activeText

)

return;

const size =

parseInt(

window

.getComputedStyle(

activeText

)

.fontSize

);

activeText.style.fontSize =

size - 5 +

"px";

}



function changeColor(

color

){

if(

!activeText

)

return;

activeText.style.color =

color;

}



function setFont(

font

){

if(

!activeText

)

return;

activeText.style.fontFamily =

font;

}



console.log(

"STEP 21 LOADED"

);