const video = document.getElementById('video');
const capturedPreviewImg = document.getElementById('capturedPreviewImg');
const cameraPlaceholder = document.getElementById('cameraPlaceholder');
const roiOverlay = document.getElementById('roiOverlay');
const roiBox = document.getElementById('roiBox');
const roiGuideText = document.getElementById('roiGuideText');
const toggleCamBtn = document.getElementById('toggleCamBtn');
const snapPhotoBtn = document.getElementById('snapPhotoBtn');
const cameraErrorBox = document.getElementById('cameraErrorBox');
const cameraErrorDetail = document.getElementById('cameraErrorDetail');
const uploadBtn = document.getElementById('uploadBtn');
const imageUpload = document.getElementById('imageUpload');

const processedCanvas = document.getElementById('processedCanvas');
const pCtx = processedCanvas.getContext('2d', { willReadFrequently: true });

const ocrBadge = document.getElementById('ocrBadge');
const stabilityText = document.getElementById('stabilityText');

const webhookUrlInput = document.getElementById('webhookUrlInput');
const saveWebhookBtn = document.getElementById('saveWebhookBtn');
const testWebhookBtn = document.getElementById('testWebhookBtn');
const webhookStatusBadge = document.getElementById('webhookStatusBadge');

const currentDateLabel = document.getElementById('currentDateLabel');
const liveClockLabel = document.getElementById('liveClockLabel');
const meterPointSelect = document.getElementById('meterPointSelect');
const customMeterInput = document.getElementById('customMeterInput');
const fileNamePreview = document.getElementById('fileNamePreview');

const slot1Card = document.getElementById('slot1Card');
const slot2Card = document.getElementById('slot2Card');
const selectSlot1Btn = document.getElementById('selectSlot1Btn');
const selectSlot2Btn = document.getElementById('selectSlot2Btn');
const valueSlot1 = document.getElementById('valueSlot1');
const valueSlot2 = document.getElementById('valueSlot2');
const clearSlot1Btn = document.getElementById('clearSlot1Btn');
const clearSlot2Btn = document.getElementById('clearSlot2Btn');
const slot1EditTag = document.getElementById('slot1EditTag');
const slot2EditTag = document.getElementById('slot2EditTag');
const liveQualityBadge = document.getElementById('liveQualityBadge');
const saveBtn = document.getElementById('saveBtn');
const resetSlotsBtn = document.getElementById('resetSlotsBtn');
const gtSlot1 = document.getElementById('gtSlot1');
const gtSlot2 = document.getElementById('gtSlot2');

const historyList = document.getElementById('historyList');
const emptyState = document.getElementById('emptyState');
const itemCount = document.getElementById('itemCount');
const retrySyncBtn = document.getElementById('retrySyncBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const clearAllBtn = document.getElementById('clearAllBtn');

const tabScanBtn = document.getElementById('tabScanBtn');
const tabDashBtn = document.getElementById('tabDashBtn');
const scanView = document.getElementById('scanView');
const dashView = document.getElementById('dashView');
const dashSourceLabel = document.getElementById('dashSourceLabel');
const dashMeterSelect = document.getElementById('dashMeterSelect');
const dashDateFilter = document.getElementById('dashDateFilter');
const clearDashDateBtn = document.getElementById('clearDashDateBtn');
const refreshDashBtn = document.getElementById('refreshDashBtn');

const kpiSumT1 = document.getElementById('kpiSumT1');
const kpiSumT2 = document.getElementById('kpiSumT2');
const kpiAvgT1 = document.getElementById('kpiAvgT1');
const kpiSdT1 = document.getElementById('kpiSdT1');
const kpiExactMatch = document.getElementById('kpiExactMatch');
const kpiAvgCer = document.getElementById('kpiAvgCer');
const kpiOcrAcc = document.getElementById('kpiOcrAcc');
const kpiAnomalyCount = document.getElementById('kpiAnomalyCount');

const forecastEqBadge = document.getElementById('forecastEqBadge');
const kpiMaxMinCombo = document.getElementById('kpiMaxMinCombo');
const forecastNext1 = document.getElementById('forecastNext1');
const forecastNext3 = document.getElementById('forecastNext3');

const sqcBoundBadge = document.getElementById('sqcBoundBadge');
const sqcConfirmedCount = document.getElementById('sqcConfirmedCount');
const sqcEditedCount = document.getElementById('sqcEditedCount');
const sqcAlertCount = document.getElementById('sqcAlertCount');
const anomalyLogBody = document.getElementById('anomalyLogBody');

const trendDirectionBadge = document.getElementById('trendDirectionBadge');
const dashTableBody = document.getElementById('dashTableBody');
const auditCountLabel = document.getElementById('auditCountLabel');

let mediaStream = null;
let isCameraActive = false;
let ocrWorker = null;
let isOcrReady = false;
let isProcessingFrame = false;
let scanTimer = null;
let latestStillDataUrl = '';
let remoteRowsCache = null;

const charts = {
  delta: null,
  stacked: null,
  dow: null,
  hist: null,
  quality: null
};

const state = {
  activeSlot: 1,
  requiredMatches: 2,
  stabilityBuffer: [],
  lastOcrValue: { 1: '', 2: '' },
  wasManuallyEdited: { 1: false, 2: false },
  lastConf: null
};

const STORAGE_RECORDS = 'kwh_simple_photo_records_v1';
const STORAGE_METER = 'kwh_simple_meter_v1';
const STORAGE_WEBHOOK = 'kwh_simple_webhook_v2';
const DEFAULT_METER = 'M01';
const DEFAULT_ENDPOINT_URL = 'https://script.google.com/macros/s/AKfycbyW1rgAOu5cSYeD59iXUj6JjB3tURBQu-R-p8Ekd5wEkY4vvZ2jHKh8FJZAXsqnO7TbRA/exec';
const METER_MAX = 999999999.99;
const READING_RE = /^\d{9}\.\d{2}$/;
const CONF_MIN = 15;
const SQC_MIN_SAMPLES = 7;

function getActiveWebhookUrl() {
  try {
    const saved = (localStorage.getItem(STORAGE_WEBHOOK) || '').trim();
    if (saved && saved.startsWith('https://script.google.com/macros/s/') && saved.includes('/exec')) {
      return saved;
    }
  } catch (_) {}
  return DEFAULT_ENDPOINT_URL;
}

webhookUrlInput.value = getActiveWebhookUrl();

let records = [];
try {
  const raw = JSON.parse(localStorage.getItem(STORAGE_RECORDS) || '[]');
  if (Array.isArray(raw)) records = raw;
} catch (_) {}

const savedMeter = localStorage.getItem(STORAGE_METER) || DEFAULT_METER;
if (savedMeter) {
  const hasOption = Array.from(meterPointSelect.options).some(o => o.value === savedMeter);
  if (hasOption && savedMeter !== 'CUSTOM') {
    meterPointSelect.value = savedMeter;
  } else {
    meterPointSelect.value = 'CUSTOM';
    customMeterInput.classList.remove('hidden');
    customMeterInput.value = savedMeter;
  }
}

let toastTimer = null;
function showToast(msg, icon = '✅') {
  const toast = document.getElementById('toast');
  document.getElementById('toastText').textContent = msg;
  document.getElementById('toastIcon').textContent = icon;
  toast.classList.remove('hidden');
  requestAnimationFrame(() => {
    toast.classList.remove('scale-95', 'opacity-0');
    toast.classList.add('scale-100', 'opacity-100');
  });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('scale-100', 'opacity-100');
    toast.classList.add('scale-95', 'opacity-0');
    setTimeout(() => toast.classList.add('hidden'), 250);
  }, 2400);
}

async function checkWebhookHealth(silent = false) {
  const url = getActiveWebhookUrl();
  if (!url) {
    webhookStatusBadge.textContent = 'ยังไม่ได้ตั้งค่าลิงก์';
    webhookStatusBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600';
    if (!silent) showToast('วางลิงก์ที่ผู้ดูแลให้ก่อน', '⚠️');
    return false;
  }
  webhookStatusBadge.textContent = 'กำลังตรวจสอบ...';
  webhookStatusBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800';
  try {
    const res = await fetch(url, { method: 'GET' });
    const data = await res.json();
    if (data && data.status === 'ok') {
      const sheetTag = data.sheet || 'kWh_Records_v2';
      webhookStatusBadge.textContent = `เชื่อม ${sheetTag} แล้ว (${data.count ?? 0} แถว)`;
      webhookStatusBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800';
      if (!silent) showToast(`เชื่อมต่อชีต ${sheetTag} สำเร็จ (${data.count ?? 0} แถว)`, '✅');
      return true;
    }
    throw new Error('Invalid response');
  } catch (_) {
    webhookStatusBadge.textContent = 'เชื่อมต่อไม่ได้ (ตรวจลิงก์ /exec)';
    webhookStatusBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-100 text-rose-700';
    if (!silent) showToast('เชื่อมต่อลิงก์ /exec ไม่ได้ กรุณาตรวจสอบสิทธิ์ Deploy', '⚠️');
    return false;
  }
}

saveWebhookBtn.addEventListener('click', async () => {
  const val = webhookUrlInput.value.trim();
  if (!val.startsWith('https://script.google.com/macros/s/') || !val.includes('/exec')) {
    showToast('ลิงก์ต้องขึ้นต้นด้วย https://script.google.com/macros/s/ และลงท้าย /exec', '⚠️');
    return;
  }
  localStorage.setItem(STORAGE_WEBHOOK, val);
  remoteRowsCache = null;
  await checkWebhookHealth(false);
});

testWebhookBtn.addEventListener('click', () => checkWebhookHealth(false));

function getDateTime() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return { date: `${y}-${m}-${d}`, time: `${hh}:${mm}:${ss}` };
}

function getMeterCode() {
  if (meterPointSelect.value === 'CUSTOM') {
    const clean = customMeterInput.value.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    return clean || DEFAULT_METER;
  }
  return meterPointSelect.value || DEFAULT_METER;
}

function buildPhotoName(meter, date, time) {
  const safeTime = (time || '00-00-00').replace(/:/g, '-');
  return `${meter}_${date}_${safeTime}.jpg`;
}

function updateFileNamePreview() {
  const dt = getDateTime();
  fileNamePreview.textContent = buildPhotoName(getMeterCode(), dt.date, dt.time);
}

function toNum(v) {
  const s = String(v ?? '').replace(/,/g, '').trim();
  if (!s || !/^\d+(\.\d+)?$/.test(s)) return null;
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
}

function isSameReading(aStr, bStr) {
  const a = String(aStr ?? '').trim();
  const b = String(bStr ?? '').trim();
  if (!a || !b) return false;
  const na = toNum(a);
  const nb = toNum(b);
  if (na !== null && nb !== null) return Math.abs(na - nb) < 0.0001;
  return a === b;
}

function deltaOf(prev, cur) {
  const raw = cur - prev;
  if (raw >= 0) return Number(raw.toFixed(2));
  const nearMax = prev > METER_MAX * 0.99;
  const nearZero = cur < METER_MAX * 0.01;
  if (nearMax && nearZero) return Number((1000000000 - prev + cur).toFixed(2));
  return Number(raw.toFixed(2));
}

function evaluateDataQuality(meter, v1Str, v2Str) {
  const v1 = v1Str.trim();
  const v2 = v2Str.trim();
  const gt1 = gtSlot1.value.trim();
  const gt2 = gtSlot2.value.trim();

  if (!v1 && !v2) {
    return { status: 'ค่าว่าง', level: 'warn', delta1: null };
  }

  const n1 = v1 ? toNum(v1) : null;
  const n2 = v2 ? toNum(v2) : null;
  if ((v1 && n1 === null) || (v2 && n2 === null)) {
    return { status: 'รูปแบบตัวเลขผิดปกติ', level: 'error', delta1: null };
  }

  if (gt1 && isSameReading(v1, gt1) && (!gt2 || isSameReading(v2, gt2))) {
    return { status: 'ปกติ (ตรงสมุดจด)', level: 'ok', delta1: null };
  }

  const prevRec = records.find(r => (r.meter || DEFAULT_METER) === meter && toNum(r.value1) !== null);
  const prev1 = prevRec ? toNum(prevRec.value1) : null;
  const delta1 = (n1 !== null && prev1 !== null) ? deltaOf(prev1, n1) : null;

  if (delta1 !== null && delta1 < 0) {
    return { status: `ค่าลดลงผิดปกติ (${delta1})`, level: 'error', delta1 };
  }

  return { status: 'ปกติ (ผ่านเกณฑ์)', level: 'ok', delta1 };
}

function refreshLiveQuality() {
  const res = evaluateDataQuality(getMeterCode(), valueSlot1.value, valueSlot2.value);
  liveQualityBadge.textContent = res.status;
  if (!valueSlot1.value.trim() && !valueSlot2.value.trim()) {
    liveQualityBadge.className = 'px-2 py-0.5 rounded-md font-semibold bg-slate-200 text-slate-700';
  } else if (res.level === 'error') {
    liveQualityBadge.className = 'px-2 py-0.5 rounded-md font-semibold bg-rose-100 text-rose-700';
  } else {
    liveQualityBadge.className = 'px-2 py-0.5 rounded-md font-semibold bg-emerald-100 text-emerald-700';
  }
}

meterPointSelect.addEventListener('change', () => {
  if (meterPointSelect.value === 'CUSTOM') {
    customMeterInput.classList.remove('hidden');
    customMeterInput.focus();
  } else {
    customMeterInput.classList.add('hidden');
    localStorage.setItem(STORAGE_METER, meterPointSelect.value);
  }
  updateFileNamePreview();
  refreshLiveQuality();
});

customMeterInput.addEventListener('input', () => {
  localStorage.setItem(STORAGE_METER, getMeterCode());
  updateFileNamePreview();
  refreshLiveQuality();
});

function updateClock() {
  const dt = getDateTime();
  currentDateLabel.textContent = dt.date;
  liveClockLabel.textContent = dt.time;
  updateFileNamePreview();
}

function selectSlot(slot) {
  state.activeSlot = slot;
  state.stabilityBuffer = [];
  stabilityText.textContent = `รอจับเลขสำหรับ "ค่าที่ ${slot}" (0/${state.requiredMatches})`;
  roiBox.classList.remove('bg-emerald-400/20');

  const is1 = slot === 1;
  selectSlot1Btn.className = is1
    ? 'px-3 py-1 rounded-lg text-xs font-bold bg-emerald-600 text-white transition'
    : 'px-3 py-1 rounded-lg text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-700 transition';
  selectSlot2Btn.className = !is1
    ? 'px-3 py-1 rounded-lg text-xs font-bold bg-emerald-600 text-white transition'
    : 'px-3 py-1 rounded-lg text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-700 transition';

  slot1Card.className = is1
    ? 'p-3 rounded-xl border-2 border-emerald-500 bg-emerald-50/40 transition space-y-2 min-w-0'
    : 'p-3 rounded-xl border-2 border-slate-200 bg-slate-50/60 transition space-y-2 min-w-0';
  slot2Card.className = !is1
    ? 'p-3 rounded-xl border-2 border-emerald-500 bg-emerald-50/40 transition space-y-2 min-w-0'
    : 'p-3 rounded-xl border-2 border-slate-200 bg-slate-50/60 transition space-y-2 min-w-0';

  roiGuideText.textContent = `กำลังสแกนลง: ค่าสะสม T${slot}`;
}

function checkManualEdit(slot) {
  const el = slot === 1 ? valueSlot1 : valueSlot2;
  const tag = slot === 1 ? slot1EditTag : slot2EditTag;
  const val = el.value.trim();
  if (val && val !== state.lastOcrValue[slot]) {
    state.wasManuallyEdited[slot] = true;
    tag.textContent = 'แก้ไขแล้ว';
    tag.className = 'text-[11px] font-semibold text-amber-600';
  } else if (!val) {
    state.wasManuallyEdited[slot] = false;
    tag.textContent = 'ยังไม่แก้';
    tag.className = 'text-[11px] font-medium text-slate-400';
  }
  refreshLiveQuality();
}

valueSlot1.addEventListener('input', () => checkManualEdit(1));
valueSlot2.addEventListener('input', () => checkManualEdit(2));
gtSlot1.addEventListener('input', refreshLiveQuality);
gtSlot2.addEventListener('input', refreshLiveQuality);
selectSlot1Btn.addEventListener('click', () => selectSlot(1));
selectSlot2Btn.addEventListener('click', () => selectSlot(2));

clearSlot1Btn.addEventListener('click', () => {
  valueSlot1.value = '';
  state.lastOcrValue[1] = '';
  state.wasManuallyEdited[1] = false;
  slot1EditTag.textContent = 'ยังไม่แก้';
  slot1EditTag.className = 'text-[11px] font-medium text-slate-400';
  refreshLiveQuality();
});

clearSlot2Btn.addEventListener('click', () => {
  valueSlot2.value = '';
  state.lastOcrValue[2] = '';
  state.wasManuallyEdited[2] = false;
  slot2EditTag.textContent = 'ยังไม่แก้';
  slot2EditTag.className = 'text-[11px] font-medium text-slate-400';
  refreshLiveQuality();
});

resetSlotsBtn.addEventListener('click', () => {
  valueSlot1.value = '';
  valueSlot2.value = '';
  state.lastOcrValue = { 1: '', 2: '' };
  state.wasManuallyEdited = { 1: false, 2: false };
  slot1EditTag.textContent = 'ยังไม่แก้';
  slot2EditTag.textContent = 'ยังไม่แก้';
  slot1EditTag.className = 'text-[11px] font-medium text-slate-400';
  slot2EditTag.className = 'text-[11px] font-medium text-slate-400';
  state.stabilityBuffer = [];
  stabilityText.textContent = `รอจับเลขสำหรับ "ค่าที่ ${state.activeSlot}" (0/${state.requiredMatches})`;
  gtSlot1.value = '';
  gtSlot2.value = '';
  refreshLiveQuality();
  showToast('ล้าง 2 ช่องแล้ว', '🧹');
});

function extractNumbers(rawText) {
  if (!rawText) return [];
  const cleaned = rawText.replace(/[^0-9.\r\n]/g, ' ');
  return (cleaned.match(/\d{9}\.\d{2}/g) || []).slice(0, 2);
}

async function initOcr() {
  try {
    ocrWorker = await Tesseract.createWorker('eng', 1, {
      workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',
      corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0/',
      langPath: 'https://cdn.jsdelivr.net/gh/naptha/tessdata@gh-pages/4.0.0',
      workerBlobURL: true
    });
    await ocrWorker.setParameters({
      tessedit_char_whitelist: '0123456789.',
      tessedit_pageseg_mode: '6'
    });
    isOcrReady = true;
    ocrBadge.className = 'px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 flex items-center gap-1.5 shrink-0';
    ocrBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-500"></span><span>AI พร้อม</span>';
  } catch (e) {
    ocrBadge.className = 'px-2.5 py-1 rounded-full text-xs font-medium bg-rose-100 text-rose-800 flex items-center gap-1.5 shrink-0';
    ocrBadge.innerHTML = '<span>AI โหลดไม่ได้ (พิมพ์เองได้)</span>';
  }
}

async function toggleCamera() {
  if (isCameraActive) {
    stopCamera();
  } else {
    cameraErrorBox.classList.add('hidden');
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      }).catch(() => navigator.mediaDevices.getUserMedia({ video: true, audio: false }));

      video.srcObject = mediaStream;
      await video.play();
      isCameraActive = true;
      capturedPreviewImg.classList.add('hidden');
      video.classList.remove('hidden');
      cameraPlaceholder.classList.add('hidden');
      roiOverlay.classList.remove('hidden');
      toggleCamBtn.className = 'py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs sm:text-sm transition';
      toggleCamBtn.textContent = 'หยุดกล้อง';
      startScanLoop();
    } catch (err) {
      cameraErrorBox.classList.remove('hidden');
      if (err.name === 'NotAllowedError') {
        cameraErrorDetail.textContent = 'ไม่ได้รับอนุญาตให้ใช้กล้อง กรุณาอนุญาตสิทธิ์กล้องหรือเปิดผ่าน HTTPS';
      }
    }
  }
}

function stopCamera() {
  if (scanTimer) clearInterval(scanTimer);
  scanTimer = null;
  if (mediaStream) {
    mediaStream.getTracks().forEach(t => t.stop());
    mediaStream = null;
  }
  isCameraActive = false;
  video.classList.add('hidden');
  roiOverlay.classList.add('hidden');
  if (!latestStillDataUrl) {
    cameraPlaceholder.classList.remove('hidden');
  }
  toggleCamBtn.className = 'py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm transition';
  toggleCamBtn.textContent = 'เปิดกล้องสแกน';
}

function showStillImage(dataUrl) {
  latestStillDataUrl = dataUrl;
  capturedPreviewImg.src = dataUrl;
  capturedPreviewImg.classList.remove('hidden');
  cameraPlaceholder.classList.add('hidden');
}

async function processImageElement(imgEl, fullMode = true) {
  preprocessToCanvas(imgEl, fullMode);
  if (isOcrReady) {
    showToast('กำลังอ่านค่าหน่วยไฟจากภาพ...', '🔍');
    await runOcr(true);
  } else {
    showToast('เตรียมภาพเรียบร้อย พิมพ์ค่าหน่วยไฟได้เลย', '🖼️');
  }
}

snapPhotoBtn.addEventListener('click', async () => {
  if (!isCameraActive || !video.videoWidth || !video.videoHeight) {
    showToast('เปิดกล้องก่อน แล้วกด "ถ่ายภาพ" ได้เลยครับ', '📷');
    return;
  }

  const snapCanvas = document.createElement('canvas');
  snapCanvas.width = video.videoWidth;
  snapCanvas.height = video.videoHeight;
  snapCanvas.getContext('2d').drawImage(video, 0, 0);
  const stillDataUrl = snapCanvas.toDataURL('image/jpeg', 0.8);

  stopCamera();
  showStillImage(stillDataUrl);

  const img = new Image();
  img.onload = async () => {
    await processImageElement(img, true);
  };
  img.src = stillDataUrl;
  showToast('ถ่ายภาพหน้าจอมิเตอร์แล้ว', '📸');
});

function preprocessToCanvas(srcEl, fullMode = false) {
  const w = srcEl.videoWidth || srcEl.naturalWidth || srcEl.width;
  const h = srcEl.videoHeight || srcEl.naturalHeight || srcEl.height;
  if (!w || !h) return false;

  const cropW = Math.floor(w * (fullMode ? 0.78 : 0.86));
  const cropH = Math.floor(h * (fullMode ? 0.34 : 0.18));
  const sx = Math.floor((w - cropW) / 2);
  const sy = Math.floor((h - cropH) / 2);

  const scale = cropW > 760 ? 760 / cropW : Math.max(1, 560 / Math.max(1, cropW));
  const dw = Math.max(1, Math.floor(cropW * scale));
  const dh = Math.max(1, Math.floor(cropH * scale));
  const pad = 16;

  processedCanvas.width = dw + pad * 2;
  processedCanvas.height = dh + pad * 2;
  pCtx.fillStyle = '#ffffff';
  pCtx.fillRect(0, 0, processedCanvas.width, processedCanvas.height);
  pCtx.drawImage(srcEl, sx, sy, cropW, cropH, pad, pad, dw, dh);

  const img = pCtx.getImageData(0, 0, processedCanvas.width, processedCanvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const v = gray < 180 ? 0 : 255;
    d[i] = d[i + 1] = d[i + 2] = v;
  }
  pCtx.putImageData(img, 0, 0);
  return true;
}

function setSlotValue(slot, val) {
  if (state.wasManuallyEdited[slot]) return;
  const input = slot === 1 ? valueSlot1 : valueSlot2;
  input.value = val;
  state.lastOcrValue[slot] = val;
  refreshLiveQuality();
}

async function runOcr(singleShot = false) {
  if (!ocrWorker) return;
  const { data } = await ocrWorker.recognize(processedCanvas);
  state.lastConf = typeof data.confidence === 'number' ? data.confidence : null;

  const nums = extractNumbers(data.text || '');
  if (!nums.length) {
    if (singleShot) stabilityText.textContent = 'ไม่พบตัวเลขรูปแบบ 9 หลัก จุด 2 หลัก (พิมพ์เองได้)';
    return;
  }

  if (singleShot) {
    if (nums.length >= 2) {
      setSlotValue(1, nums[0]);
      setSlotValue(2, nums[1]);
      stabilityText.textContent = `อ่านได้ 2 ค่า: ${nums[0]} และ ${nums[1]}`;
    } else {
      setSlotValue(state.activeSlot, nums[0]);
      stabilityText.textContent = `อ่านได้ (ค่าที่ ${state.activeSlot}): ${nums[0]}`;
    }
    return;
  }

  const val = nums[0];
  const buf = state.stabilityBuffer;
  if (buf[buf.length - 1] === val) buf.push(val);
  else state.stabilityBuffer = [val];

  stabilityText.textContent = `ค่าที่ ${state.activeSlot}: ${val} (${state.stabilityBuffer.length}/${state.requiredMatches})`;
  if (state.stabilityBuffer.length >= state.requiredMatches) {
    roiBox.classList.add('bg-emerald-400/20');
    setSlotValue(state.activeSlot, val);
    if (nums.length >= 2 && state.activeSlot === 1) setSlotValue(2, nums[1]);
  }
}

function startScanLoop() {
  if (scanTimer) clearInterval(scanTimer);
  scanTimer = setInterval(async () => {
    if (!isCameraActive || !isOcrReady || isProcessingFrame) return;
    isProcessingFrame = true;
    try {
      if (preprocessToCanvas(video, false)) await runOcr(false);
    } finally {
      isProcessingFrame = false;
    }
  }, 550);
}

uploadBtn.addEventListener('click', () => imageUpload.click());
imageUpload.addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  stopCamera();
  const reader = new FileReader();
  reader.onload = (ev) => {
    const dataUrl = ev.target.result;
    showStillImage(dataUrl);
    const img = new Image();
    img.onload = async () => {
      await processImageElement(img, true);
    };
    img.src = dataUrl;
  };
  reader.readAsDataURL(file);
  e.target.value = '';
});

function capturePhoto(maxWidth = 480, quality = 0.55) {
  let src = null;
  let w = 0;
  let h = 0;

  if (isCameraActive && video.videoWidth && video.videoHeight) {
    src = video;
    w = video.videoWidth;
    h = video.videoHeight;
  } else if (latestStillDataUrl && capturedPreviewImg.naturalWidth && capturedPreviewImg.naturalHeight) {
    src = capturedPreviewImg;
    w = capturedPreviewImg.naturalWidth;
    h = capturedPreviewImg.naturalHeight;
  } else if (processedCanvas.width && processedCanvas.height) {
    src = processedCanvas;
    w = processedCanvas.width;
    h = processedCanvas.height;
  }

  if (!src) return null;

  const scale = w > maxWidth ? maxWidth / w : 1;
  const tw = Math.round(w * scale);
  const th = Math.round(h * scale);

  const c = document.createElement('canvas');
  c.width = tw;
  c.height = th;
  c.getContext('2d').drawImage(src, 0, 0, tw, th);

  const mimeType = 'image/jpeg';
  const dataUrl = c.toDataURL(mimeType, quality);
  const base64 = dataUrl.split(',')[1] || '';
  return { dataUrl, base64, mimeType };
}

function saveRecordsLocal() {
  try {
    localStorage.setItem(STORAGE_RECORDS, JSON.stringify(records));
  } catch (_) {
    for (let i = records.length - 1; i >= 0; i--) {
      if (records[i].photoPreview) {
        records[i].photoPreview = '';
        break;
      }
    }
    try {
      localStorage.setItem(STORAGE_RECORDS, JSON.stringify(records));
    } catch (_) {}
  }
}

function getEditStatus() {
  const e1 = state.wasManuallyEdited[1];
  const e2 = state.wasManuallyEdited[2];
  if (e1 && e2) return 'แก้ทั้ง 2 ค่า';
  if (e1) return 'แก้ค่าที่ 1';
  if (e2) return 'แก้ค่าที่ 2';
  return 'ไม่แก้';
}

function qcDecide(v1, v2, conf1) {
  if (!READING_RE.test(v1)) return { status: 'reject', reason: 'รูปแบบค่าที่ 1 ไม่ถูกต้อง' };
  if (v2 && !READING_RE.test(v2)) return { status: 'reject', reason: 'รูปแบบค่าที่ 2 ไม่ถูกต้อง' };

  const meter = getMeterCode();
  const prevRec = records.find(r => (r.meter || DEFAULT_METER) === meter && READING_RE.test(r.value1 || ''));
  if (prevRec) {
    const d = deltaOf(Number(prevRec.value1), Number(v1));
    if (d < 0) return { status: 'flag', reason: 'ค่าลดลงโดยไม่ใช่ rollover' };
  }

  if (conf1 !== null && conf1 < CONF_MIN) {
    return { status: 'flag', reason: `ความมั่นใจ OCR ต่ำ (${Math.round(conf1)})` };
  }
  return { status: 'pass', reason: '' };
}

function compareToTruth(raw, truth) {
  if (!truth) return { exact: '', errors: '', cer: '' };
  if (!raw) return { exact: 'FALSE', errors: truth.length, cer: 1 };
  let errs = 0;
  const L = Math.max(raw.length, truth.length);
  for (let i = 0; i < L; i++) {
    if (raw[i] !== truth[i]) errs++;
  }
  return {
    exact: raw === truth ? 'TRUE' : 'FALSE',
    errors: errs,
    cer: Number((errs / truth.length).toFixed(4))
  };
}

function stripDataUrlPrefix(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  const idx = s.indexOf(',');
  return idx >= 0 ? s.slice(idx + 1) : s;
}

function buildSheetPayload(item, photoBase64) {
  return {
    rowId: String(item.id ?? item.rowId ?? '').trim(),
    date: String(item.date ?? '').trim(),
    time: String(item.time ?? '').trim(),
    meter: String(item.meter ?? DEFAULT_METER).trim() || DEFAULT_METER,
    value1: String(item.value1 ?? ''),
    value2: String(item.value2 ?? ''),
    editStatus: String(item.editStatus ?? 'ไม่แก้'),
    qualityStatus: String(item.qualityStatus ?? ''),
    ocrConf: item.ocrConf ?? '',
    ocrRaw1: String(item.ocrRaw1 ?? ''),
    ocrRaw2: String(item.ocrRaw2 ?? ''),
    groundTruth1: String(item.groundTruth1 ?? ''),
    groundTruth2: String(item.groundTruth2 ?? ''),
    exactMatch1: item.exactMatch1 ?? '',
    charErrors1: item.charErrors1 ?? '',
    cer1: item.cer1 ?? '',
    exactMatch2: item.exactMatch2 ?? '',
    charErrors2: item.charErrors2 ?? '',
    cer2: item.cer2 ?? '',
    photoName: String(item.photoName ?? ''),
    photoBase64: stripDataUrlPrefix(photoBase64),
    photoMimeType: 'image/jpeg'
  };
}

async function sendToSheet(item, photoBase64) {
  const url = getActiveWebhookUrl();
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(buildSheetPayload(item, photoBase64))
    });
    const data = await res.json();
    if (data && data.status === 'ok') {
      remoteRowsCache = null;
      return true;
    }
    return false;
  } catch (_) {
    return false;
  }
}

async function sendReview(item) {
  const url = getActiveWebhookUrl();
  if (!url) return false;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'review',
        rowId: String(item.id),
        value1: item.value1,
        qualityStatus: item.qualityStatus
      })
    });
    const data = await res.json();
    if (data && data.status === 'ok') {
      remoteRowsCache = null;
      return true;
    }
    return false;
  } catch (_) {
    return false;
  }
}

async function retryUnsynced(showAlert = false) {
  const pendingNew = records.filter(r => r.synced === false);
  const pendingReviews = records.filter(r => r.reviewPending === true && r.synced !== false);

  if (!pendingNew.length && !pendingReviews.length) {
    if (showAlert) showToast('ไม่มีรายการค้างส่ง', '✅');
    return;
  }

  for (const r of pendingNew) {
    const b64 = r.photoPreview ? stripDataUrlPrefix(r.photoPreview) : '';
    r.synced = await sendToSheet(r, b64);
    if (r.synced && r.reviewPending) {
      const okRev = await sendReview(r);
      if (okRev) r.reviewPending = false;
    }
  }

  for (const r of pendingReviews) {
    const okRev = await sendReview(r);
    if (okRev) r.reviewPending = false;
  }

  saveRecordsLocal();
  renderList();
  await checkWebhookHealth(true);
  if (showAlert) showToast(`ซิงก์รายการค้างเรียบร้อย (${pendingNew.length + pendingReviews.length} รายการ)`, '✅');
}

retrySyncBtn.addEventListener('click', () => retryUnsynced(true));

saveBtn.addEventListener('click', async () => {
  const v1 = valueSlot1.value.trim();
  const v2 = valueSlot2.value.trim();
  const gt1 = gtSlot1.value.trim();
  const gt2 = gtSlot2.value.trim();

  if (!v1) {
    showToast('ต้องมีค่าที่ 1 (T1) ก่อนบันทึก', '⚠️');
    return;
  }
  if ((gt1 && !READING_RE.test(gt1)) || (gt2 && !READING_RE.test(gt2))) {
    showToast('ค่าจากสมุดต้องเป็นรูปแบบ 9 หลัก จุด 2 หลัก', '⚠️');
    return;
  }

  const rawConf = state.wasManuallyEdited[1] ? null : state.lastConf;
  const conf1 = rawConf !== null ? Math.round(rawConf) : '';
  const qc = qcDecide(v1, v2, rawConf);
  if (qc.status === 'reject') {
    showToast(`ไม่บันทึก: ${qc.reason}`, '⛔');
    return;
  }

  const ocrRaw1 = state.lastOcrValue[1] || '';
  const ocrRaw2 = state.lastOcrValue[2] || '';
  const cmp1 = (ocrRaw1 && gt1) ? compareToTruth(ocrRaw1, gt1) : { exact: '', errors: '', cer: '' };
  const cmp2 = (ocrRaw2 && gt2) ? compareToTruth(ocrRaw2, gt2) : { exact: '', errors: '', cer: '' };

  const hasGt1 = Boolean(gt1);
  const hasGt2 = Boolean(gt2);
  const sameV1 = hasGt1 && isSameReading(v1, gt1);
  const sameV2 = !hasGt2 || (Boolean(v2) && isSameReading(v2, gt2));
  const isConfirmedByBook = hasGt1 && sameV1 && sameV2;

  const finalMismatch1 = Boolean(v1 && gt1 && !isSameReading(v1, gt1));
  const finalMismatch2 = Boolean(v2 && gt2 && !isSameReading(v2, gt2));

  let qStatus = 'ปกติ (ผ่านเกณฑ์)';
  if (isConfirmedByBook) {
    qStatus = 'ปกติ (ตรงสมุดจด)';
  } else if (finalMismatch1 || finalMismatch2) {
    qStatus = 'ตรวจต่อ: ค่าที่บันทึกไม่ตรงสมุดจด';
  } else if (qc.status === 'flag') {
    qStatus = `ตรวจต่อ: ${qc.reason}`;
  }

  const dt = getDateTime();
  const meter = getMeterCode();
  const photo = capturePhoto(480, 0.55);

  const item = {
    id: Date.now(),
    date: dt.date,
    time: dt.time,
    meter,
    value1: v1,
    value2: v2,
    editStatus: getEditStatus(),
    qualityStatus: qStatus,
    photoName: photo ? buildPhotoName(meter, dt.date, dt.time) : 'ไม่มีรูป',
    photoPreview: photo ? photo.dataUrl : '',
    ocrConf: conf1,
    ocrRaw1,
    ocrRaw2,
    groundTruth1: gt1,
    groundTruth2: gt2,
    exactMatch1: cmp1.exact,
    charErrors1: cmp1.errors,
    cer1: cmp1.cer,
    exactMatch2: cmp2.exact,
    charErrors2: cmp2.errors,
    cer2: cmp2.cer,
    synced: false,
    reviewPending: false
  };

  records.unshift(item);
  remoteRowsCache = null;
  saveRecordsLocal();
  renderList();
  refreshLiveQuality();

  gtSlot1.value = '';
  gtSlot2.value = '';

  item.synced = await sendToSheet(item, photo ? photo.base64 : '');
  saveRecordsLocal();
  renderList();
  setTimeout(() => checkWebhookHealth(true), 1200);

  showToast(
    item.synced ? `บันทึกลงชีตแล้ว [${meter}]` : 'ส่งชีตไม่สำเร็จ เก็บไว้ในเครื่องแล้ว',
    item.synced ? '✅' : '⚠️'
  );
});

async function markReviewed(id) {
  const r = records.find(x => x.id === id);
  if (!r) return;
  const ans = prompt(`ค่าที่เห็นจากรูปจริง T1 (เว้นว่าง = ยืนยันค่าเดิม ${r.value1}):`, '');
  if (ans === null) return;
  const corrected = ans.trim();
  if (corrected && !READING_RE.test(corrected)) {
    showToast('รูปแบบต้องเป็น 9 หลัก จุด 2 หลัก', '⚠️');
    return;
  }
  if (corrected) r.value1 = corrected;
  r.qualityStatus = corrected ? 'ตรวจแล้ว (แก้ค่า)' : 'ตรวจแล้ว (ยืนยันค่า)';
  r.reviewedAt = new Date().toISOString();
  r.reviewPending = true;
  saveRecordsLocal();
  renderList();
  remoteRowsCache = null;

  const ok = await sendReview(r);
  if (ok) {
    r.reviewPending = false;
    saveRecordsLocal();
    renderList();
  }
  showToast(
    ok ? 'บันทึกการตรวจลงชีตแล้ว' : 'บันทึกในเครื่องแล้ว กดซิงก์ซ้ำได้ภายหลัง',
    ok ? '✅' : '⚠️'
  );
}
window.markReviewed = markReviewed;

function removeItem(id) {
  records = records.filter(r => r.id !== id);
  saveRecordsLocal();
  renderList();
  refreshLiveQuality();
}
window.removeItem = removeItem;

function renderList() {
  itemCount.textContent = records.length;
  Array.from(historyList.children).forEach(el => {
    if (el.id !== 'emptyState') el.remove();
  });
  if (!records.length) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  records.forEach(r => {
    const li = document.createElement('li');
    li.className = 'p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2.5';

    const thumb = r.photoPreview
      ? `<img src="${r.photoPreview}" alt="รูปมิเตอร์" class="w-16 h-12 object-cover rounded-lg border border-slate-300 shrink-0 bg-slate-200" />`
      : `<div class="w-16 h-12 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400 shrink-0">ไม่มีรูป</div>`;

    const qStatus = r.qualityStatus || 'ปกติ (ผ่านเกณฑ์)';
    const qBadgeCls = qStatus.includes('ผิดปกติ')
      ? 'bg-rose-100 text-rose-700'
      : (qStatus.includes('ตรวจต่อ') ? 'bg-amber-100 text-amber-800'
        : (qStatus.startsWith('ตรวจแล้ว') ? 'bg-sky-100 text-sky-700' : 'bg-emerald-100 text-emerald-700'));

    const isSyncedAll = r.synced && !r.reviewPending;
    const syncTag = isSyncedAll
      ? `<span class="px-1.5 py-0.5 rounded bg-sky-100 text-sky-700 font-semibold">ซิงก์แล้ว</span>`
      : `<span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-semibold">รอซิงก์</span>`;

    const reviewBtn = qStatus.includes('ตรวจต่อ')
      ? `<button type="button" onclick="markReviewed(${r.id})" class="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold">ตรวจแล้ว</button>`
      : '';

    li.innerHTML = `
      <div class="flex items-start gap-2.5 min-w-0">
        ${thumb}
        <div class="space-y-1 min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span class="px-1.5 py-0.5 rounded bg-slate-800 text-white font-bold">${r.meter}</span>
            <span class="font-semibold text-slate-700">${r.date}</span>
            <span class="text-slate-500 font-mono">${r.time}</span>
            <span class="px-1.5 py-0.5 rounded ${r.editStatus === 'ไม่แก้' ? 'bg-slate-200 text-slate-600' : 'bg-amber-100 text-amber-800'}">${r.editStatus}</span>
            <span class="px-1.5 py-0.5 rounded font-semibold ${qBadgeCls}">${qStatus}</span>
            ${syncTag}
            ${reviewBtn}
          </div>
          <div class="text-xs sm:text-sm font-bold font-mono flex flex-wrap gap-x-3">
            <span>ค่าที่ 1: <span class="text-emerald-700">${r.value1 || '-'}</span></span>
            <span>ค่าที่ 2: <span class="text-blue-700">${r.value2 || '-'}</span></span>
          </div>
          <p class="text-[10px] text-slate-400 font-mono truncate">${r.photoName || ''}</p>
        </div>
      </div>
      <button type="button" onclick="removeItem(${r.id})" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0">✕</button>
    `;
    historyList.appendChild(li);
  });
}

exportCsvBtn.addEventListener('click', () => {
  if (!records.length) {
    showToast('ไม่มีข้อมูลสำหรับส่งออก CSV', '⚠️');
    return;
  }
  let csv = '\uFEFFวันที่,เวลา,จุดตรวจ,ค่าที่ 1,ค่าที่ 2,สถานะการแก้ค่า,คุณภาพข้อมูล,ความมั่นใจ OCR,OCR ดิบ T1,OCR ดิบ T2,Ground truth T1,Ground truth T2,CER T1,CER T2,ชื่อไฟล์รูป\n';
  [...records].reverse().forEach(r => {
    csv += `"${r.date}","${r.time}","${r.meter}","${r.value1}","${r.value2}","${r.editStatus}","${r.qualityStatus || 'ปกติ'}","${r.ocrConf ?? ''}","${r.ocrRaw1 || ''}","${r.ocrRaw2 || ''}","${r.groundTruth1 || ''}","${r.groundTruth2 || ''}","${r.cer1 ?? ''}","${r.cer2 ?? ''}","${r.photoName || ''}"\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `meter-kwh-v2-${getDateTime().date}.csv`;
  link.click();
  showToast('ดาวน์โหลด CSV แล้ว', '📊');
});

clearAllBtn.addEventListener('click', () => {
  if (!records.length) return;
  records = [];
  localStorage.setItem(STORAGE_RECORDS, '[]');
  renderList();
  refreshLiveQuality();
  showToast('ล้างทั้งหมดแล้ว', '🧹');
});

toggleCamBtn.addEventListener('click', toggleCamera);

function setActiveTab(mode) {
  const isDash = mode === 'dash';
  scanView.classList.toggle('hidden', isDash);
  dashView.classList.toggle('hidden', !isDash);

  tabScanBtn.className = !isDash
    ? 'py-2 px-3 rounded-lg text-xs font-bold bg-white text-emerald-700 shadow-sm transition'
    : 'py-2 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition';
  tabDashBtn.className = isDash
    ? 'py-2 px-3 rounded-lg text-xs font-bold bg-white text-emerald-700 shadow-sm transition'
    : 'py-2 px-3 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition';

  if (isDash) renderDashboard(true);
}

tabScanBtn.addEventListener('click', () => setActiveTab('scan'));
tabDashBtn.addEventListener('click', () => setActiveTab('dash'));

function computeLinearTrend(values) {
  const n = values.length;
  if (n < 2) return { line: values.slice(), slope: 0, intercept: values[0] || 0 };
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }
  const denom = n * sumXX - sumX * sumX;
  const slope = denom === 0 ? 0 : (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  const line = values.map((_, i) => Number((intercept + slope * i).toFixed(2)));
  return { line, slope, intercept };
}

function computeMeanSd(values) {
  const n = values.length;
  if (!n) return { mean: 0, sd: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / n;
  if (n < 2) return { mean, sd: 0 };
  const variance = values.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / (n - 1);
  return { mean, sd: Math.sqrt(variance) };
}

function sortChronological(rows) {
  return [...rows].sort((a, b) => {
    const ka = `${a.date || ''} ${a.time || ''}`;
    const kb = `${b.date || ''} ${b.time || ''}`;
    return ka.localeCompare(kb);
  });
}

function renderChart(key, canvasId, config) {
  const el = document.getElementById(canvasId);
  if (!el || typeof Chart === 'undefined') return;
  if (charts[key]) charts[key].destroy();
  charts[key] = new Chart(el, config);
}

async function loadDashboardRows(force = false) {
  const url = getActiveWebhookUrl();
  const localMap = {};
  records.forEach(r => {
    const k = `${r.date || ''}|${r.time || ''}|${r.meter || DEFAULT_METER}`;
    if (r.photoPreview) localMap[k] = r.photoPreview;
  });

  if (!url) {
    dashSourceLabel.textContent = 'แสดงข้อมูลในเครื่องนี้';
    return [...records].map(r => ({
      date: r.date,
      time: r.time,
      meter: r.meter || DEFAULT_METER,
      value1: r.value1 || '',
      value2: r.value2 || '',
      editStatus: r.editStatus || 'ไม่แก้',
      qualityStatus: r.qualityStatus || 'ปกติ',
      groundTruth1: r.groundTruth1 || '',
      groundTruth2: r.groundTruth2 || '',
      exactMatch1: r.exactMatch1 || '',
      cer1: r.cer1 ?? '',
      exactMatch2: r.exactMatch2 || '',
      cer2: r.cer2 ?? '',
      photoUrl: r.photoPreview || ''
    }));
  }

  if (remoteRowsCache && !force) {
    dashSourceLabel.textContent = `ซิงก์แล้ว (${remoteRowsCache.length} รายการ)`;
    return remoteRowsCache;
  }

  try {
    dashSourceLabel.textContent = 'กำลังซิงก์ข้อมูล...';
    const res = await fetch(url, { method: 'GET' });
    const data = await res.json();
    if (data && data.status === 'ok' && Array.isArray(data.rows)) {
      remoteRowsCache = data.rows.map(row => {
        const dt = row[0] || '';
        const tm = row[1] || '';
        const mt = row[2] || DEFAULT_METER;
        const k = `${dt}|${tm}|${mt}`;
        const driveUrl = String(row[19] || '').startsWith('http')
          ? row[19]
          : String(row.find(c => String(c).startsWith('http')) || '');
        return {
          date: dt,
          time: tm,
          meter: mt,
          value1: row[3] || '',
          value2: row[4] || '',
          editStatus: row[5] || 'ไม่แก้',
          qualityStatus: row[6] || 'ปกติ (ผ่านเกณฑ์)',
          groundTruth1: row[10] || '',
          groundTruth2: row[11] || '',
          exactMatch1: row[12] || '',
          cer1: row[14] || '',
          exactMatch2: row[15] || '',
          cer2: row[17] || '',
          photoUrl: driveUrl || localMap[k] || ''
        };
      });

      const remoteKeys = new Set(remoteRowsCache.map(x => `${x.date}|${x.time}|${x.meter}`));
      const pendingLocal = records
        .filter(r => r.synced === false && !remoteKeys.has(`${r.date}|${r.time}|${r.meter || DEFAULT_METER}`))
        .map(r => ({
          date: r.date,
          time: r.time,
          meter: r.meter || DEFAULT_METER,
          value1: r.value1 || '',
          value2: r.value2 || '',
          editStatus: r.editStatus || 'ไม่แก้',
          qualityStatus: r.qualityStatus || 'ปกติ',
          groundTruth1: r.groundTruth1 || '',
          groundTruth2: r.groundTruth2 || '',
          exactMatch1: r.exactMatch1 || '',
          cer1: r.cer1 ?? '',
          exactMatch2: r.exactMatch2 || '',
          cer2: r.cer2 ?? '',
          photoUrl: r.photoPreview || ''
        }));
      remoteRowsCache = [...remoteRowsCache, ...pendingLocal];

      dashSourceLabel.textContent = `อัปเดตแล้วจาก ${data.sheet || 'kWh_Records_v2'} (${remoteRowsCache.length} รายการ)`;
      return remoteRowsCache;
    }
  } catch (_) {
    dashSourceLabel.textContent = 'ซิงก์ไม่ได้ชั่วคราว แสดงข้อมูลในเครื่องแทน';
  }

  return [...records].map(r => ({
    date: r.date,
    time: r.time,
    meter: r.meter || DEFAULT_METER,
    value1: r.value1 || '',
    value2: r.value2 || '',
    editStatus: r.editStatus || 'ไม่แก้',
    qualityStatus: r.qualityStatus || 'ปกติ',
    groundTruth1: r.groundTruth1 || '',
    groundTruth2: r.groundTruth2 || '',
    exactMatch1: r.exactMatch1 || '',
    cer1: r.cer1 ?? '',
    exactMatch2: r.exactMatch2 || '',
    cer2: r.cer2 ?? '',
    photoUrl: r.photoPreview || ''
  }));
}

async function renderDashboard(force = false) {
  const allRows = await loadDashboardRows(force);
  const meters = Array.from(new Set([DEFAULT_METER, ...allRows.map(r => r.meter || DEFAULT_METER)]));
  const prevChoice = dashMeterSelect.value || 'ALL';
  dashMeterSelect.innerHTML = '<option value="ALL">ทุกจุดตรวจ</option>' +
    meters.map(m => `<option value="${m}">${m}</option>`).join('');
  if (meters.includes(prevChoice) || prevChoice === 'ALL') dashMeterSelect.value = prevChoice;

  const chosenMeter = dashMeterSelect.value;
  const chosenDate = (dashDateFilter.value || '').trim();

  const sortedAll = sortChronological(allRows);
  const lastByMeter = {};
  const withDeltas = sortedAll.map(r => {
    const m = r.meter || DEFAULT_METER;
    const n1 = toNum(r.value1);
    const n2 = toNum(r.value2);
    const prev = lastByMeter[m] || { v1: null, v2: null };

    const delta1 = (n1 !== null && prev.v1 !== null) ? deltaOf(prev.v1, n1) : null;
    const delta2 = (n2 !== null && prev.v2 !== null) ? deltaOf(prev.v2, n2) : null;

    if (n1 !== null) prev.v1 = n1;
    if (n2 !== null) prev.v2 = n2;
    lastByMeter[m] = prev;

    return { ...r, meter: m, n1, n2, delta1, delta2 };
  });

  const filtered = withDeltas.filter(r => {
    const okMeter = chosenMeter === 'ALL' || r.meter === chosenMeter;
    const okDate = !chosenDate || r.date === chosenDate;
    return okMeter && okDate;
  });

  const positiveDeltas1 = filtered.map(r => r.delta1).filter(d => d !== null && d >= 0);
  const { mean: avgD1, sd: sdD1 } = computeMeanSd(positiveDeltas1);
  const upperBound = avgD1 + 2 * sdD1;
  const lowerBound = Math.max(0, avgD1 - 2 * sdD1);

  const sumD1 = positiveDeltas1.reduce((a, b) => a + b, 0);
  const sumD2 = filtered.map(r => r.delta2).filter(d => d !== null && d >= 0).reduce((a, b) => a + b, 0);
  const maxD1 = positiveDeltas1.length ? Math.max(...positiveDeltas1) : 0;
  const minD1 = positiveDeltas1.length ? Math.min(...positiveDeltas1) : 0;

  const uniqueDates = new Set(filtered.map(r => r.date).filter(Boolean));
  const avgPerDay = uniqueDates.size > 0 ? sumD1 / uniqueDates.size : 0;

  let gtSamples = 0;
  let gtExactCount = 0;
  const cerValues = [];

  let confirmedCount = 0;
  let editedCount = 0;
  let alertCount = 0;
  let cleanNormalCount = 0;
  let reviewCount = 0;
  const alerts = [];

  const evaluated = filtered.map(r => {
    const em1 = String(r.exactMatch1 || '').trim().toUpperCase();
    if (em1 === 'TRUE' || em1 === 'FALSE') {
      gtSamples += 1;
      if (em1 === 'TRUE') gtExactCount += 1;
      const c1 = parseFloat(r.cer1);
      if (Number.isFinite(c1)) cerValues.push(c1);
    }

    const isEdited = Boolean(r.editStatus && r.editStatus !== 'ไม่แก้');
    if (isEdited) editedCount += 1;
    else confirmedCount += 1;

    const v1Trim = String(r.value1 || '').trim();
    const v2Trim = String(r.value2 || '').trim();
    const gt1Trim = String(r.groundTruth1 || '').trim();
    const gt2Trim = String(r.groundTruth2 || '').trim();
    const qRaw = String(r.qualityStatus || '');

    // เทียบเชิงตัวเลข (isSameReading) เพื่อไม่ให้ติดปัญหา Sheets ตัดศูนย์หน้า/หลัง
    const sameV1 = Boolean(v1Trim && gt1Trim && isSameReading(v1Trim, gt1Trim));
    const sameV2 = !gt2Trim || (Boolean(v2Trim) && isSameReading(v2Trim, gt2Trim));
    const isConfirmedByBook = Boolean(v1Trim && gt1Trim && sameV1 && sameV2);
    const isReviewed = qRaw.startsWith('ตรวจแล้ว') || qRaw.includes('ตรงสมุดจด') || isConfirmedByBook;

    const alertReasons = [];
    if (v1Trim && r.n1 === null) alertReasons.push('รูปแบบตัวเลขผิดปกติ');
    if (!isReviewed && r.delta1 !== null && positiveDeltas1.length >= SQC_MIN_SAMPLES && sdD1 > 0 && r.delta1 > upperBound) {
      alertReasons.push(`Spike Alert (> +2SD: ${r.delta1})`);
    }

    const reviewReasons = [];
    if (!isReviewed) {
      if (r.delta1 !== null && r.delta1 < 0) reviewReasons.push(`ค่าลดลง (${r.delta1})`);
      if ((v1Trim && gt1Trim && !isSameReading(v1Trim, gt1Trim)) || (v2Trim && gt2Trim && !isSameReading(v2Trim, gt2Trim))) {
        reviewReasons.push('ไม่ตรงสมุดจด');
      }
      if (qRaw.includes('ตรวจต่อ')) reviewReasons.push('ตรวจต่อ');
    }

    let badgeText = 'ปกติ (ผ่านเกณฑ์)';
    let badgeKind = 'ok';

    if (alertReasons.length > 0) {
      alertCount += 1;
      badgeText = alertReasons.join(' • ');
      badgeKind = 'error';
      alerts.push({ ...r, alertText: badgeText });
    } else if (reviewReasons.length > 0) {
      reviewCount += 1;
      badgeText = `รอตรวจ: ${reviewReasons.join(' • ')}`;
      badgeKind = 'warn';
    } else if (qRaw.startsWith('ตรวจแล้ว')) {
      badgeText = qRaw;
      badgeKind = 'reviewed';
      cleanNormalCount += 1;
    } else if (isConfirmedByBook) {
      badgeText = 'ปกติ (ตรงสมุดจด)';
      badgeKind = 'ok';
      cleanNormalCount += 1;
    } else if (isEdited) {
      badgeText = 'แก้ไขด้วยมือ';
      badgeKind = 'warn';
    } else {
      cleanNormalCount += 1;
    }

    return { ...r, isEdited, badgeText, badgeKind };
  });

  const nTotal = evaluated.length;
  const ocrAccPct = nTotal > 0 ? Math.round((confirmedCount / nTotal) * 100) : 0;

  kpiSumT1.textContent = sumD1.toFixed(2);
  kpiSumT2.textContent = `Δ T2 รวม: ${sumD2.toFixed(2)}`;
  kpiAvgT1.textContent = avgD1.toFixed(2);
  kpiSdT1.textContent = `SD: ${sdD1.toFixed(2)} • เฉลี่ย/วัน: ${avgPerDay.toFixed(2)}`;

  if (gtSamples > 0) {
    const exactPct = ((gtExactCount / gtSamples) * 100).toFixed(1);
    const meanCer = cerValues.length ? (cerValues.reduce((a, b) => a + b, 0) / cerValues.length).toFixed(4) : '0.0000';
    kpiExactMatch.textContent = `${exactPct}%`;
    kpiAvgCer.textContent = `CER เฉลี่ย: ${meanCer} (${gtSamples} ตัวอย่าง)`;
  } else {
    kpiExactMatch.textContent = '-';
    kpiAvgCer.textContent = 'CER เฉลี่ย: รอข้อมูลสมุดจด';
  }

  kpiOcrAcc.textContent = `${ocrAccPct}%`;
  kpiAnomalyCount.textContent = `ผิดปกติ: ${alertCount} จาก ${nTotal} รายการ`;
  kpiMaxMinCombo.textContent = positiveDeltas1.length ? `${maxD1.toFixed(2)} / ${minD1.toFixed(2)}` : '0.00 / 0.00';

  sqcBoundBadge.textContent = positiveDeltas1.length >= SQC_MIN_SAMPLES
    ? `เกณฑ์ ±2SD: [${lowerBound.toFixed(2)} , ${upperBound.toFixed(2)}]`
    : `เกณฑ์ ±2SD: รอข้อมูล ≥ ${SQC_MIN_SAMPLES} รอบ`;
  sqcConfirmedCount.textContent = String(confirmedCount);
  sqcEditedCount.textContent = String(editedCount);
  sqcAlertCount.textContent = String(alertCount);

  if (!alerts.length) {
    anomalyLogBody.innerHTML = '<tr><td colspan="6" class="py-3 text-center text-slate-400">ไม่พบรายการผิดปกติในตัวกรองปัจจุบัน</td></tr>';
  } else {
    anomalyLogBody.innerHTML = [...alerts].reverse().slice(0, 20).map(a => {
      const dStr = a.delta1 === null ? '-' : (a.delta1 >= 0 ? `+${a.delta1}` : `${a.delta1}`);
      return `
        <tr>
          <td class="py-1.5 pr-2 font-mono whitespace-nowrap">${a.date || ''} ${a.time || ''}</td>
          <td class="py-1.5 px-2 font-bold">${a.meter}</td>
          <td class="py-1.5 px-2 font-mono">${a.value1 || '-'}</td>
          <td class="py-1.5 px-2 font-mono text-rose-700 font-bold">${dStr}</td>
          <td class="py-1.5 px-2">${a.editStatus || 'ไม่แก้'}</td>
          <td class="py-1.5 pl-2"><span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-semibold">${a.alertText}</span></td>
        </tr>
      `;
    }).join('');
  }

  auditCountLabel.textContent = `${nTotal} รายการ`;
  const tableRows = [...evaluated].reverse().slice(0, 30);
  if (!tableRows.length) {
    dashTableBody.innerHTML = '<tr><td colspan="7" class="py-4 text-center text-slate-400">ยังไม่มีข้อมูล</td></tr>';
  } else {
    dashTableBody.innerHTML = tableRows.map(r => {
      const dStr = r.delta1 === null ? '-' : (r.delta1 >= 0 ? `+${r.delta1}` : `${r.delta1}`);
      const dCls = r.delta1 === null ? 'text-slate-400' : (r.delta1 < 0 ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold');
      const bCls = r.badgeKind === 'error'
        ? 'bg-rose-100 text-rose-700'
        : (r.badgeKind === 'warn' ? 'bg-amber-100 text-amber-800'
          : (r.badgeKind === 'reviewed' ? 'bg-sky-100 text-sky-700' : 'bg-emerald-100 text-emerald-700'));
      const linkHtml = r.photoUrl
        ? `<a href="${r.photoUrl}" target="_blank" rel="noopener" class="text-emerald-700 underline font-semibold">ดูรูป</a>`
        : `<span class="text-slate-400">-</span>`;
      return `
        <tr>
          <td class="py-2 pr-2 font-mono whitespace-nowrap">${r.date || ''} ${r.time || ''}</td>
          <td class="py-2 px-2 font-bold">${r.meter}</td>
          <td class="py-2 px-2 font-mono">${r.value1 || '-'}</td>
          <td class="py-2 px-2 font-mono ${dCls}">${dStr}</td>
          <td class="py-2 px-2 font-mono">${r.value2 || '-'}</td>
          <td class="py-2 px-2"><span class="px-1.5 py-0.5 rounded font-semibold ${bCls}">${r.badgeText}</span></td>
          <td class="py-2 pl-2">${linkHtml}</td>
        </tr>
      `;
    }).join('');
  }

  const seriesRows = evaluated.filter(r => r.delta1 !== null).slice(-25);
  const deltaVals = seriesRows.map(r => r.delta1);
  const { line: trendLine, slope, intercept } = computeLinearTrend(deltaVals);
  const meanLine = deltaVals.map(() => Number(avgD1.toFixed(2)));
  const uclLine = deltaVals.map(() => Number(upperBound.toFixed(2)));
  const lclLine = deltaVals.map(() => Number(lowerBound.toFixed(2)));

  if (deltaVals.length < 2) {
    trendDirectionBadge.textContent = 'รอข้อมูลผลต่างอย่างน้อย 2 รอบ';
    trendDirectionBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600';
    forecastEqBadge.textContent = 'สมการ: รอข้อมูล ≥ 2 รอบ';
    forecastNext1.textContent = '- kWh';
    forecastNext3.textContent = '- kWh';
  } else {
    const sign = slope >= 0 ? '+' : '-';
    forecastEqBadge.textContent = `ŷ = ${intercept.toFixed(2)} ${sign} ${Math.abs(slope).toFixed(2)}t`;
    const nextIdx = deltaVals.length;
    const f1 = Math.max(0, intercept + slope * nextIdx);
    const f2 = Math.max(0, intercept + slope * (nextIdx + 1));
    const f3 = Math.max(0, intercept + slope * (nextIdx + 2));
    forecastNext1.textContent = `${f1.toFixed(2)} kWh`;
    forecastNext3.textContent = `${(f1 + f2 + f3).toFixed(2)} kWh`;

    if (slope > 0.05) {
      trendDirectionBadge.textContent = `แนวโน้มเพิ่มขึ้น (+${slope.toFixed(2)} / รอบ)`;
      trendDirectionBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800';
    } else if (slope < -0.05) {
      trendDirectionBadge.textContent = `แนวโน้มลดลง (${slope.toFixed(2)} / รอบ)`;
      trendDirectionBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800';
    } else {
      trendDirectionBadge.textContent = `แนวโน้มทรงตัว (${slope.toFixed(2)} / รอบ)`;
      trendDirectionBadge.className = 'text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-100 text-blue-800';
    }
  }

  renderChart('delta', 'deltaChartCanvas', {
    type: 'line',
    data: {
      labels: seriesRows.map(r => `${r.date || ''} ${r.time || ''}`.trim()),
      datasets: [
        {
          label: 'Δ ค่าที่ 1 (kWh)',
          data: deltaVals,
          borderColor: '#0098DB',
          backgroundColor: 'rgba(0, 152, 219, 0.14)',
          tension: 0.25,
          fill: true
        },
        {
          label: 'เส้นแนวโน้ม (Linear Trend)',
          data: trendLine,
          borderColor: '#2563eb',
          borderDash: [6, 4],
          pointRadius: 0,
          fill: false
        },
        {
          label: 'ค่าเฉลี่ย (Mean)',
          data: meanLine,
          borderColor: '#10b981',
          borderDash: [3, 3],
          pointRadius: 0,
          fill: false
        },
        {
          label: 'UCL (+2SD)',
          data: uclLine,
          borderColor: '#e11d48',
          borderDash: [4, 4],
          pointRadius: 0,
          fill: false
        },
        {
          label: 'LCL (-2SD)',
          data: lclLine,
          borderColor: '#f59e0b',
          borderDash: [4, 4],
          pointRadius: 0,
          fill: false
        }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });

  const byDate = {};
  evaluated.forEach(r => {
    if (!r.date) return;
    if (!byDate[r.date]) byDate[r.date] = { d1: 0, d2: 0 };
    if (r.delta1 !== null && r.delta1 >= 0) byDate[r.date].d1 += r.delta1;
    if (r.delta2 !== null && r.delta2 >= 0) byDate[r.date].d2 += r.delta2;
  });
  const dateLabels = Object.keys(byDate).sort().slice(-14);

  renderChart('stacked', 'stackedT1T2Canvas', {
    type: 'bar',
    data: {
      labels: dateLabels,
      datasets: [
        {
          label: 'Δ ค่าที่ 1 (T1)',
          data: dateLabels.map(d => Number(byDate[d].d1.toFixed(2))),
          backgroundColor: '#0098DB'
        },
        {
          label: 'Δ ค่าที่ 2 (T2)',
          data: dateLabels.map(d => Number(byDate[d].d2.toFixed(2))),
          backgroundColor: '#00557A'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } }
    }
  });

  const dowOrder = [1, 2, 3, 4, 5, 6, 0];
  const dowLabels = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];
  const dowBuckets = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  evaluated.forEach(r => {
    if (!r.date || r.delta1 === null || r.delta1 < 0) return;
    const parts = r.date.split('-').map(Number);
    if (parts.length === 3) {
      const dtObj = new Date(parts[0], parts[1] - 1, parts[2]);
      if (!Number.isNaN(dtObj.getTime())) {
        dowBuckets[dtObj.getDay()].push(r.delta1);
      }
    }
  });
  const dowAvgs = dowOrder.map(idx => {
    const arr = dowBuckets[idx];
    if (!arr.length) return 0;
    return Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(2));
  });

  renderChart('dow', 'dowChartCanvas', {
    type: 'bar',
    data: {
      labels: dowLabels,
      datasets: [{
        label: 'เฉลี่ย Δ ค่าที่ 1 (kWh)',
        data: dowAvgs,
        backgroundColor: '#6366f1',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } }
    }
  });

  const binsCount = 6;
  let histLabels = ['-'];
  let histCounts = [0];
  if (positiveDeltas1.length > 0) {
    const hMin = Math.min(...positiveDeltas1);
    const hMax = Math.max(...positiveDeltas1);
    if (hMax === hMin) {
      histLabels = [`${hMin.toFixed(1)}`];
      histCounts = [positiveDeltas1.length];
    } else {
      const step = (hMax - hMin) / binsCount;
      histLabels = [];
      histCounts = Array(binsCount).fill(0);
      for (let b = 0; b < binsCount; b++) {
        const lo = hMin + b * step;
        const hi = lo + step;
        histLabels.push(`${lo.toFixed(1)}-${hi.toFixed(1)}`);
      }
      positiveDeltas1.forEach(val => {
        const idx = Math.min(binsCount - 1, Math.floor((val - hMin) / step));
        histCounts[idx] += 1;
      });
    }
  }

  renderChart('hist', 'histChartCanvas', {
    type: 'bar',
    data: {
      labels: histLabels,
      datasets: [{
        label: 'ความถี่ (รอบ)',
        data: histCounts,
        backgroundColor: '#0ea5e9',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    }
  });

  renderChart('quality', 'qualityChartCanvas', {
    type: 'bar',
    data: {
      labels: ['ผ่านเกณฑ์', 'แก้ไขด้วยมือ', 'รอตรวจ', 'ผิดปกติ (Alert)'],
      datasets: [{
        label: 'จำนวนรายการ',
        data: [cleanNormalCount, editedCount, reviewCount, alertCount],
        backgroundColor: ['#10b981', '#f59e0b', '#facc15', '#e11d48'],
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    }
  });
}

dashMeterSelect.addEventListener('change', () => renderDashboard(false));
dashDateFilter.addEventListener('change', () => renderDashboard(false));
clearDashDateBtn.addEventListener('click', () => {
  dashDateFilter.value = '';
  renderDashboard(false);
});
refreshDashBtn.addEventListener('click', () => renderDashboard(true));

updateClock();
setInterval(updateClock, 1000);
renderList();
refreshLiveQuality();
checkWebhookHealth(true);
retryUnsynced(false);
initOcr();