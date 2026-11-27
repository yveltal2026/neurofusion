import { NextResponse } from "next/server";

const EMBED_SCRIPT = `(function () {
  if (window.__aesterosWebEyeLoaded) return;
  window.__aesterosWebEyeLoaded = true;

  var scriptEl = document.currentScript;
  var scriptSrc = scriptEl ? scriptEl.src : "";
  var apiOrigin = scriptSrc ? new URL(scriptSrc).origin : "";
  if (!apiOrigin) return;

  var params = new URLSearchParams(window.location.search);
  var token = params.get("nf_token") || sessionStorage.getItem("aesteros_nf_token");
  if (!token) return;
  sessionStorage.setItem("aesteros_nf_token", token);

  var storageKey = "aesteros_we_state_" + token;
  var state = null;
  try {
    state = JSON.parse(sessionStorage.getItem(storageKey) || "null");
  } catch (e) {
    state = null;
  }

  var sampleQueue = [];
  var startedAt = Date.now();
  var rawFrames = [];
  var MAX_FRAMES = 4000;
  var lastGazeAt = 0;
  var trackerReady = false;
  var trackerError = null;
  var trackerProgress = "Iniciando cámara y modelo…";
  var lightingMessage = "Verificando iluminación…";
  var lightingOk = true;
  var iframeEl = null;
  var listenersStarted = false;
  var barStatusEl = null;

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function median(arr) {
    if (!arr.length) return null;
    var sorted = arr.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function saveState() {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(state));
    } catch (e) {}
  }

  function currentStep() {
    if (!state || !state.steps) return null;
    return state.steps[state.stepIndex] || null;
  }

  function applyCalibration(fit, nx, ny) {
    if (!fit) return { x: nx, y: ny };
    var x = (nx - fit.center.x) / fit.scale.x;
    var y = (ny - fit.center.y) / fit.scale.y;
    return {
      x: fit.x[0] * x + fit.x[1] * y + fit.x[2],
      y: fit.y[0] * x + fit.y[1] * y + fit.y[2]
    };
  }

  function fitCalibrationJS(pairs, minPoints) {
    if (pairs.length < minPoints) {
      throw new Error("Faltan puntos de calibración.");
    }
    var n = pairs.length;
    var cx = 0, cy = 0;
    for (var i = 0; i < n; i++) {
      cx += pairs[i].gaze.x;
      cy += pairs[i].gaze.y;
    }
    cx /= n;
    cy /= n;
    var sx = 0, sy = 0;
    for (var j = 0; j < n; j++) {
      sx += Math.pow(pairs[j].gaze.x - cx, 2);
      sy += Math.pow(pairs[j].gaze.y - cy, 2);
    }
    sx = Math.sqrt(sx / n);
    sy = Math.sqrt(sy / n);
    if (sx < 0.005 || sy < 0.005) {
      throw new Error("La mirada quedó fija o sin variación suficiente. Recoloca tu rostro y vuelve a calibrar.");
    }
    var rows = [];
    var corr = 0;
    for (var k = 0; k < n; k++) {
      var rx = (pairs[k].gaze.x - cx) / sx;
      var ry = (pairs[k].gaze.y - cy) / sy;
      rows.push([rx, ry, 1]);
      corr += rx * ry;
    }
    corr /= n;
    if (Math.abs(corr) > 0.98) {
      throw new Error("No se distinguieron ambos ejes de la mirada. Repite la calibración sin mover la cabeza.");
    }

    function solve(axis) {
      var a = [];
      for (var r = 0; r < 3; r++) {
        var row = [];
        for (var c = 0; c < 3; c++) {
          var sum = 0;
          for (var m = 0; m < n; m++) sum += rows[m][r] * rows[m][c];
          if (r === c && r < 2) sum += 0.01;
          row.push(sum);
        }
        var rhs = 0;
        for (var m2 = 0; m2 < n; m2++) rhs += rows[m2][r] * pairs[m2].target[axis];
        row.push(rhs);
        a.push(row);
      }
      for (var p = 0; p < 3; p++) {
        var pivot = a[p][p];
        if (Math.abs(pivot) < 1e-8) throw new Error("No se pudo ajustar la calibración.");
        for (var j2 = p; j2 < 4; j2++) a[p][j2] /= pivot;
        for (var k2 = 0; k2 < 3; k2++) {
          if (k2 === p) continue;
          var factor = a[k2][p];
          for (var j3 = p; j3 < 4; j3++) a[k2][j3] -= factor * a[p][j3];
        }
      }
      return [a[0][3], a[1][3], a[2][3]];
    }

    return {
      center: { x: cx, y: cy },
      scale: { x: sx, y: sy },
      x: solve("x"),
      y: solve("y")
    };
  }

  function flush(isFinal) {
    if (!state || !state.sessionId) return;
    if (!sampleQueue.length && !isFinal) return;
    var batch = sampleQueue.splice(0, 500);
    var payload = JSON.stringify({
      sessionId: state.sessionId,
      validation: state.validation || {},
      stepEvents: state.stepEvents || [],
      samples: batch,
      final: !!isFinal
    });
    var url = apiOrigin + "/api/s/" + encodeURIComponent(token) + "/web-eyetrack/events";
    if (isFinal && navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([payload], { type: "application/json" }));
      return;
    }
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true
    }).catch(function () {});
  }

  function pushSample(kind, normX, normY) {
    var step = currentStep();
    if (!step) return;
    var vw = Math.max(window.innerWidth || 1, 100);
    var vh = Math.max(window.innerHeight || 1, 100);
    var docEl = document.documentElement;
    var docW = Math.max(docEl.scrollWidth || vw, vw);
    var docH = Math.max(docEl.scrollHeight || vh, vh);
    sampleQueue.push({
      t: Math.max(0, Date.now() - startedAt),
      x: clamp01(normX),
      y: clamp01(normY),
      scrollX: Math.max(0, window.scrollX || 0),
      scrollY: Math.max(0, window.scrollY || 0),
      vw: vw,
      vh: vh,
      docW: docW,
      docH: docH,
      stepId: step.id,
      kind: kind
    });
  }

  function ensureTrackerIframe(previewSlot) {
    if (!iframeEl) {
      iframeEl = document.createElement("iframe");
      iframeEl.id = "aesteros-we-tracker";
      iframeEl.src = apiOrigin + "/embed/eyetrack";
      iframeEl.setAttribute("allow", "camera *");
      iframeEl.title = "Rastreador ocular Aesteros";
      document.body.appendChild(iframeEl);
    }
    if (previewSlot) {
      var rect = previewSlot.getBoundingClientRect();
      iframeEl.style.cssText =
        "position:fixed;left:" + Math.round(rect.left) + "px;top:" + Math.round(rect.top) +
        "px;width:" + Math.max(200, Math.round(rect.width)) + "px;height:" + Math.max(150, Math.round(rect.height)) +
        "px;z-index:2147483647;border:1px solid #374151;border-radius:10px;background:#000;";
    } else {
      iframeEl.style.cssText =
        "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;border:0;z-index:-1;";
    }
  }

  function recentStats() {
    var now = performance.now();
    var recent = rawFrames.filter(function (f) { return f.t > now - 1000; });
    var valid = recent.filter(function (f) { return f.valid; });
    var faceOk = recent.some(function (f) { return f.faceDetected; });
    return {
      fps: recent.length,
      validFps: valid.length,
      faceOk: faceOk,
      gazeOk: valid.length > 0
    };
  }

  window.addEventListener("message", function (event) {
    var data = event.data;
    if (!data || data.source !== "aesteros-eyetrack") return;
    if (data.type === "progress") {
      trackerProgress = data.label || "Preparando cámara…";
    } else if (data.type === "ready") {
      trackerReady = true;
      trackerError = null;
      trackerProgress = "Cámara activa";
    } else if (data.type === "lighting") {
      lightingOk = data.status === "good";
      lightingMessage = data.message || "";
    } else if (data.type === "error") {
      trackerError = data.message || "Error al acceder a la cámara.";
    } else if (data.type === "frame") {
      var ts = performance.now();
      rawFrames.push({
        t: ts,
        nx: data.nx,
        ny: data.ny,
        faceDetected: !!data.faceDetected,
        valid: !!data.valid
      });
      if (rawFrames.length > MAX_FRAMES) rawFrames.splice(0, MAX_FRAMES / 2);

      if (state && state.calibrated && state.calibrationFit && data.valid && typeof data.nx === "number" && typeof data.ny === "number") {
        var nowMs = Date.now();
        if (nowMs - lastGazeAt >= 90) {
          lastGazeAt = nowMs;
          var mapped = applyCalibration(state.calibrationFit, data.nx, data.ny);
          pushSample("gaze", mapped.x, mapped.y);
        }
      }
    }
  });

  function renderBar() {
    var existing = document.getElementById("aesteros-we-bar");
    if (existing) existing.remove();
    var step = currentStep();
    if (!step) return;

    var bar = document.createElement("div");
    bar.id = "aesteros-we-bar";
    bar.style.cssText =
      "position:fixed;bottom:16px;right:16px;z-index:2147483647;max-width:360px;background:#0b0907;color:#fff7e6;border:1px solid rgba(255,176,0,0.35);padding:14px 16px;border-radius:16px;box-shadow:0 12px 32px rgba(11,9,7,.36);font-family:'Archivo',system-ui,-apple-system,sans-serif;font-size:13px;line-height:1.45;";

    var header = document.createElement("div");
    header.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;opacity:.85;margin-bottom:4px;font-weight:600;";
    var stepLabel = document.createElement("span");
    stepLabel.textContent = "Paso " + (state.stepIndex + 1) + " de " + state.steps.length + " · " + step.title;
    barStatusEl = document.createElement("span");
    barStatusEl.style.cssText = "font-size:10px;padding:2px 6px;border-radius:999px;background:#1f2937;color:#34d399;";
    barStatusEl.textContent = "Mirada activa";
    header.appendChild(stepLabel);
    header.appendChild(barStatusEl);

    var instr = document.createElement("p");
    instr.style.cssText = "margin:0 0 10px 0;";
    instr.textContent = step.instruction;

    var actions = document.createElement("div");
    actions.style.cssText = "display:flex;align-items:center;gap:8px;";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.style.cssText =
      "background:#ffb000;color:#0b0907;border:none;border-radius:999px;padding:7px 14px;font-weight:700;font-size:12px;font-family:'Archivo',system-ui,sans-serif;cursor:pointer;";
    btn.textContent = state.stepIndex + 1 >= state.steps.length ? "Finalizar estudio" : "Siguiente paso";
    btn.onclick = function () {
      advanceStep("manual");
    };

    var recalBtn = document.createElement("button");
    recalBtn.type = "button";
    recalBtn.style.cssText =
      "background:transparent;color:#d1d5db;border:1px solid #374151;border-radius:8px;padding:6px 10px;font-size:11px;cursor:pointer;";
    recalBtn.textContent = "Recalibrar";
    recalBtn.onclick = function () {
      state.calibrated = false;
      state.calibrationFit = null;
      saveState();
      openCalibrationModal();
    };

    actions.appendChild(btn);
    actions.appendChild(recalBtn);
    bar.appendChild(header);
    bar.appendChild(instr);
    bar.appendChild(actions);
    document.body.appendChild(bar);
  }

  function advanceStep(trigger) {
    var step = currentStep();
    if (!step) return;
    var now = Math.max(0, Date.now() - startedAt);
    var ev = state.stepEvents[state.stepIndex];
    if (ev) {
      ev.completedAtMs = now;
      ev.completed = true;
      ev.trigger = trigger || "manual";
    }
    if (state.stepIndex + 1 >= state.steps.length) {
      flush(true);
      if (iframeEl && iframeEl.contentWindow) {
        iframeEl.contentWindow.postMessage({ source: "aesteros-eyetrack-host", type: "stop" }, "*");
      }
      sessionStorage.removeItem(storageKey);
      sessionStorage.removeItem("aesteros_nf_token");
      window.location.href = apiOrigin + "/s/" + encodeURIComponent(token) + "?done=1";
      return;
    }
    state.stepIndex += 1;
    var next = currentStep();
    state.stepEvents.push({
      stepId: next.id,
      startedAtMs: now,
      completedAtMs: null,
      completed: false,
      trigger: "manual"
    });
    saveState();
    renderBar();
  }

  function startTrackingListeners() {
    if (listenersStarted) return;
    listenersStarted = true;
    window.addEventListener("click", function (e) {
      if (!state || !state.calibrated) return;
      var vw = Math.max(window.innerWidth || 1, 100);
      var vh = Math.max(window.innerHeight || 1, 100);
      pushSample("click", e.clientX / vw, e.clientY / vh);
    }, { passive: true });
    window.addEventListener("pagehide", function () {
      flush(false);
    });
    setInterval(function () {
      flush(false);
      if (barStatusEl && state && state.calibrated) {
        var st = recentStats();
        barStatusEl.textContent = st.faceOk ? "Mirada activa" : "Rostro no detectado";
        barStatusEl.style.color = st.faceOk ? "#34d399" : "#fbbf24";
      }
    }, 2000);
  }

  function openCalibrationModal(initialError) {
    var oldBar = document.getElementById("aesteros-we-bar");
    if (oldBar) oldBar.remove();
    var existing = document.getElementById("aesteros-we-overlay");
    if (existing) existing.remove();

    var numPoints = (state.calibration && state.calibration.points === 5) ? 5 : 9;
    var gridFractions = numPoints === 5
      ? [[0.1, 0.1], [0.9, 0.9], [0.9, 0.1], [0.1, 0.9], [0.5, 0.5]]
      : [[0.5, 0.1], [0.5, 0.9], [0.1, 0.5], [0.9, 0.5], [0.1, 0.1], [0.9, 0.9], [0.9, 0.1], [0.1, 0.9], [0.5, 0.5]];
    var valFractions = [[0.3, 0.3], [0.7, 0.7], [0.7, 0.3], [0.3, 0.7]];

    var overlay = document.createElement("div");
    overlay.id = "aesteros-we-overlay";
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:2147483646;background:#0b0907;color:#f9fafb;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;padding:24px;user-select:none;";

    var card = document.createElement("div");
    card.style.cssText =
      "max-width:480px;width:100%;background:#17130d;border:1px solid #30281d;border-radius:16px;padding:24px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.5);";

    var title = document.createElement("h2");
    title.style.cssText = "margin:0 0 8px 0;font-size:20px;font-weight:700;";
    title.textContent = "Calibración de mirada · " + (state.studyName || "Aesteros");

    var desc = document.createElement("p");
    desc.style.cssText = "margin:0 0 16px 0;font-size:13px;color:#d1d5db;line-height:1.5;";
    desc.textContent = "Antes de comenzar el recorrido web, calibraremos tu mirada con " + numPoints + " puntos. El video permanece únicamente en tu dispositivo.";

    var previewWrap = document.createElement("div");
    previewWrap.style.cssText = "width:240px;height:180px;margin:0 auto 14px auto;border-radius:10px;background:#000;";

    var statusLine = document.createElement("p");
    statusLine.style.cssText = "margin:0 0 14px 0;font-size:12px;color:#fbbf24;min-height:18px;";
    statusLine.textContent = initialError || trackerProgress;

    var startBtn = document.createElement("button");
    startBtn.type = "button";
    startBtn.disabled = true;
    startBtn.style.cssText =
      "width:100%;background:#ffb000;color:#111827;border:none;border-radius:10px;padding:11px 16px;font-weight:700;font-size:14px;cursor:pointer;opacity:0.5;";
    startBtn.textContent = "Comenzar calibración (" + numPoints + " puntos)";

    var retryCamBtn = document.createElement("button");
    retryCamBtn.type = "button";
    retryCamBtn.style.cssText =
      "margin-top:10px;background:transparent;color:#d1d5db;border:1px solid #374151;border-radius:8px;padding:8px 12px;font-size:12px;cursor:pointer;display:none;";
    retryCamBtn.textContent = "Reintentar cámara";

    card.appendChild(title);
    card.appendChild(desc);
    card.appendChild(previewWrap);
    card.appendChild(statusLine);
    card.appendChild(startBtn);
    card.appendChild(retryCamBtn);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    var syncPos = function () { ensureTrackerIframe(previewWrap); };
    syncPos();
    window.addEventListener("resize", syncPos);

    var pollTimer = setInterval(function () {
      var st = recentStats();
      if (trackerError) {
        statusLine.style.color = "#f87171";
        statusLine.textContent = trackerError;
        retryCamBtn.style.display = "inline-block";
        startBtn.disabled = true;
        startBtn.style.opacity = "0.5";
        return;
      }
      retryCamBtn.style.display = "none";
      if (!trackerReady) {
        statusLine.style.color = "#fbbf24";
        statusLine.textContent = initialError || trackerProgress;
        return;
      }
      if (!st.faceOk) {
        statusLine.style.color = "#fbbf24";
        statusLine.textContent = "Coloca tu rostro centrado frente a la cámara.";
        startBtn.disabled = true;
        startBtn.style.opacity = "0.5";
      } else if (!lightingOk) {
        statusLine.style.color = "#fbbf24";
        statusLine.textContent = lightingMessage || "Mejora la iluminación frontal.";
        startBtn.disabled = true;
        startBtn.style.opacity = "0.5";
      } else if (!st.gazeOk) {
        statusLine.style.color = "#fbbf24";
        statusLine.textContent = "Rostro detectado. Mira de frente para detectar tu mirada…";
        startBtn.disabled = true;
        startBtn.style.opacity = "0.5";
      } else {
        statusLine.style.color = "#34d399";
        statusLine.textContent = initialError ? (initialError + " (" + st.validFps + " lecturas/s)") : ("Cámara y mirada listas (" + st.validFps + " lecturas/s).");
        startBtn.disabled = false;
        startBtn.style.opacity = "1";
      }
    }, 350);

    retryCamBtn.onclick = function () {
      trackerError = null;
      trackerReady = false;
      if (iframeEl && iframeEl.contentWindow) {
        iframeEl.contentWindow.postMessage({ source: "aesteros-eyetrack-host", type: "restart" }, "*");
      }
    };

    startBtn.onclick = function () {
      clearInterval(pollTimer);
      window.removeEventListener("resize", syncPos);
      ensureTrackerIframe(null);
      runDotCalibration(overlay, gridFractions, valFractions, numPoints);
    };
  }

  function runDotCalibration(overlay, gridFractions, valFractions, numPoints) {
    overlay.innerHTML = "";
    overlay.style.zIndex = "2147483647";
    var pairs = [];
    var relocations = {};
    var idx = 0;
    var busy = false;
    var dotShownAt = performance.now();

    var instr = document.createElement("p");
    instr.style.cssText = "position:absolute;top:16px;left:16px;right:16px;text-align:center;font-size:14px;color:#e5e7eb;margin:0;";

    var errMsg = document.createElement("p");
    errMsg.style.cssText = "position:absolute;bottom:20px;left:16px;right:16px;text-align:center;font-size:13px;color:#f87171;margin:0;";

    var dot = document.createElement("button");
    dot.type = "button";
    dot.style.cssText =
      "position:absolute;width:52px;height:52px;transform:translate(-50%,-50%);border-radius:9999px;border:4px solid #f9fafb;background:transparent;cursor:pointer;";

    overlay.appendChild(instr);
    overlay.appendChild(errMsg);
    overlay.appendChild(dot);

    function showPoint(i) {
      dotShownAt = performance.now();
      var fx = gridFractions[i][0];
      var fy = gridFractions[i][1];
      dot.style.left = (fx * window.innerWidth) + "px";
      dot.style.top = (fy * window.innerHeight) + "px";
      dot.style.background = "transparent";
      dot.disabled = true;
      instr.textContent = "Calibración · Punto " + (i + 1) + " de " + gridFractions.length + ". Mira el punto y tócalo o haz clic cuando se ilumine.";
      setTimeout(function () {
        dot.style.background = "#ffb000";
        dot.disabled = false;
      }, 900);
    }

    dot.onclick = function () {
      if (busy) return;
      busy = true;
      errMsg.textContent = "";
      dot.disabled = true;
      var clickPerf = performance.now();
      instr.textContent = "Registrando mirada… sigue mirando el punto.";

      function collectWindow() {
        var endPerf = performance.now();
        var post = rawFrames.filter(function (f) {
          return f.t >= clickPerf - 150 && f.t <= endPerf && f.valid && typeof f.nx === "number" && typeof f.ny === "number";
        });
        if (post.length >= 5) return post;
        var pre = rawFrames.filter(function (f) {
          return f.t >= Math.max(dotShownAt + 250, clickPerf - 900) && f.t <= endPerf && f.valid && typeof f.nx === "number" && typeof f.ny === "number";
        });
        return pre.length >= 5 ? pre : null;
      }

      setTimeout(function pollFixation() {
        var win = collectWindow();
        if (!win && performance.now() - clickPerf < 2400) {
          setTimeout(pollFixation, 180);
          return;
        }
        if (!win) {
          busy = false;
          errMsg.textContent = "No se captaron suficientes lecturas. Mira fijamente el punto y vuelve a hacer clic.";
          dot.disabled = false;
          return;
        }
        var satX = win.filter(function (f) { return f.nx <= 0.001 || f.nx >= 0.999; }).length / win.length;
        var satY = win.filter(function (f) { return f.ny <= 0.001 || f.ny >= 0.999; }).length / win.length;
        if (Math.max(satX, satY) >= 0.25 && (relocations[idx] || 0) < 3) {
          relocations[idx] = (relocations[idx] || 0) + 1;
          if (satX >= 0.25) gridFractions[idx][0] = gridFractions[idx][0] * 0.65 + 0.5 * 0.35;
          if (satY >= 0.25) gridFractions[idx][1] = gridFractions[idx][1] * 0.65 + 0.5 * 0.35;
          busy = false;
          errMsg.textContent = "La estimación tocó el borde; acercamos el punto al centro. Míralo y vuelve a pulsarlo.";
          showPoint(idx);
          return;
        }
        var gx = median(win.map(function (f) { return f.nx; }));
        var gy = median(win.map(function (f) { return f.ny; }));
        pairs.push({
          gaze: { x: gx, y: gy },
          target: { x: gridFractions[idx][0], y: gridFractions[idx][1] }
        });
        idx += 1;
        busy = false;
        if (idx < gridFractions.length) {
          showPoint(idx);
        } else {
          try {
            var fit = fitCalibrationJS(pairs, numPoints);
            runValidationTargets(overlay, fit, valFractions, numPoints);
          } catch (e) {
            var msg = e && e.message ? e.message : "No se pudo ajustar la calibración.";
            openCalibrationModal(msg);
          }
        }
      }, 700);
    };

    showPoint(0);
  }

  function runValidationTargets(overlay, fit, valFractions, numPoints) {
    overlay.innerHTML = "";
    var instr = document.createElement("p");
    instr.style.cssText = "position:absolute;top:16px;left:16px;right:16px;text-align:center;font-size:14px;color:#e5e7eb;margin:0;";
    instr.textContent = "Comprobando precisión… solo mira cada punto sin hacer clic.";

    var dot = document.createElement("div");
    dot.style.cssText =
      "position:absolute;width:22px;height:22px;transform:translate(-50%,-50%);border-radius:9999px;border:4px solid #f9fafb;background:#ffb000;pointer-events:none;";

    overlay.appendChild(instr);
    overlay.appendChild(dot);

    var results = [];
    var totalStart = performance.now();
    var stepIdx = 0;

    function nextTarget() {
      if (stepIdx >= valFractions.length) {
        var totalEnd = performance.now();
        var streamFrames = rawFrames.filter(function (f) { return f.t >= totalStart && f.t <= totalEnd; });
        var validCount = streamFrames.filter(function (f) { return f.valid; }).length;
        var fps = (streamFrames.length / Math.max((totalEnd - totalStart) / 1000, 0.1));
        var validRatio = streamFrames.length ? validCount / streamFrames.length : 0;
        var measuredErrs = results.filter(function (r) { return r !== null; });
        var coverage = results.length ? measuredErrs.length / results.length : 0;
        var medErrPx = median(measuredErrs);
        var minSide = Math.max(Math.min(window.innerWidth, window.innerHeight), 100);
        var medErrNorm = medErrPx !== null ? medErrPx / minSide : null;
        var reasons = [];
        if (coverage < 0.75) reasons.push("Cobertura insuficiente (" + Math.round(coverage * 100) + "%).");
        if (medErrNorm === null || medErrNorm > 0.25) reasons.push("Error elevado durante la validación.");
        if (fps < 5) reasons.push("Frecuencia de lectura baja (" + fps.toFixed(1) + " FPS).");
        var passed = reasons.length === 0;
        if (!passed) state.failedAttempts = (state.failedAttempts || 0) + 1;

        var validation = {
          passed: passed,
          measurementStatus: passed ? "validated" : "unvalidated",
          points: numPoints,
          medianErrorDeg: null,
          medianErrorPx: medErrPx !== null ? Math.round(medErrPx) : null,
          coverage: coverage,
          fps: Number(fps.toFixed(1)),
          validRatio: Number(validRatio.toFixed(2)),
          reasons: reasons,
          engineId: "webeyetrack@0.0.2"
        };
        showValidationSummary(overlay, fit, validation);
        return;
      }

      var tx = valFractions[stepIdx][0];
      var ty = valFractions[stepIdx][1];
      dot.style.left = (tx * window.innerWidth) + "px";
      dot.style.top = (ty * window.innerHeight) + "px";
      instr.textContent = "Validación " + (stepIdx + 1) + " de " + valFractions.length + ". Solo mira el punto.";
      var t0 = performance.now();
      setTimeout(function () {
        var t1 = performance.now();
        var win = rawFrames.filter(function (f) {
          return f.t >= t0 + 600 && f.t <= t1 && f.valid && typeof f.nx === "number" && typeof f.ny === "number";
        });
        if (win.length >= 3) {
          var mappedPts = win.map(function (f) { return applyCalibration(fit, f.nx, f.ny); });
          var mx = median(mappedPts.map(function (p) { return p.x; })) * window.innerWidth;
          var my = median(mappedPts.map(function (p) { return p.y; })) * window.innerHeight;
          var errPx = Math.hypot(mx - tx * window.innerWidth, my - ty * window.innerHeight);
          results.push(errPx);
        } else {
          results.push(null);
        }
        stepIdx += 1;
        nextTarget();
      }, 1500);
    }

    nextTarget();
  }

  function showValidationSummary(overlay, fit, validation) {
    overlay.innerHTML = "";
    var card = document.createElement("div");
    card.style.cssText =
      "max-width:460px;width:100%;background:#17130d;border:1px solid #30281d;border-radius:16px;padding:24px;text-align:center;color:#f9fafb;";

    var heading = document.createElement("h2");
    heading.style.cssText = "margin:0 0 8px 0;font-size:20px;font-weight:700;";
    heading.textContent = validation.passed ? "Calibración validada" : "Precisión insuficiente";

    var meta = document.createElement("p");
    meta.style.cssText = "margin:0 0 14px 0;font-size:13px;color:#d1d5db;";
    meta.textContent = "Cobertura: " + Math.round(validation.coverage * 100) + "% · " + validation.fps + " FPS" +
      (validation.medianErrorPx !== null ? " · Error mediano: " + validation.medianErrorPx + " px" : "");

    card.appendChild(heading);
    card.appendChild(meta);

    if (!validation.passed && validation.reasons.length) {
      var reasonP = document.createElement("p");
      reasonP.style.cssText = "margin:0 0 14px 0;font-size:12px;color:#fca5a5;";
      reasonP.textContent = validation.reasons.join(" ");
      card.appendChild(reasonP);
    }

    function acceptAndBegin(limited) {
      if (limited) validation.measurementStatus = "limited";
      state.calibrated = true;
      state.calibrationFit = fit;
      state.validation = validation;
      if (!state.startedAt) {
        state.startedAt = Date.now();
        if (state.stepEvents && state.stepEvents[state.stepIndex]) {
          state.stepEvents[state.stepIndex].startedAtMs = 0;
        }
      }
      startedAt = state.startedAt;
      saveState();
      overlay.remove();
      ensureTrackerIframe(null);
      startTrackingListeners();
      renderBar();
      flush(false);
    }

    if (validation.passed) {
      var goBtn = document.createElement("button");
      goBtn.type = "button";
      goBtn.style.cssText =
        "width:100%;background:#ffb000;color:#111827;border:none;border-radius:10px;padding:11px 16px;font-weight:700;font-size:14px;cursor:pointer;margin-bottom:8px;";
      goBtn.textContent = "Comenzar recorrido web";
      goBtn.onclick = function () { acceptAndBegin(false); };
      card.appendChild(goBtn);
    }

    var retryBtn = document.createElement("button");
    retryBtn.type = "button";
    retryBtn.style.cssText =
      "width:100%;background:" + (validation.passed ? "transparent" : "#ffb000") + ";color:" + (validation.passed ? "#d1d5db" : "#111827") + ";border:" + (validation.passed ? "1px solid #374151" : "none") + ";border-radius:10px;padding:10px 16px;font-weight:600;font-size:13px;cursor:pointer;";
    retryBtn.textContent = "Recalibrar";
    retryBtn.onclick = function () { openCalibrationModal(""); };
    card.appendChild(retryBtn);

    if (!validation.passed && (state.failedAttempts || 0) >= 1) {
      var limBtn = document.createElement("button");
      limBtn.type = "button";
      limBtn.style.cssText =
        "width:100%;margin-top:8px;background:transparent;color:#d1d5db;border:1px solid #374151;border-radius:10px;padding:9px 14px;font-size:12px;cursor:pointer;";
      limBtn.textContent = "Continuar con precisión limitada";
      limBtn.onclick = function () { acceptAndBegin(true); };
      card.appendChild(limBtn);
    }

    overlay.appendChild(card);
  }

  function bootSession() {
    if (state && state.sessionId) {
      if (state.startedAt) startedAt = state.startedAt;
      var step = currentStep();
      if (state.calibrated && step && step.advanceOn === "url_match" && step.urlPattern && window.location.href.indexOf(step.urlPattern) !== -1) {
        advanceStep("url_match");
      }
      if (state.calibrated && state.calibrationFit) {
        ensureTrackerIframe(null);
        startTrackingListeners();
        renderBar();
      } else {
        openCalibrationModal();
      }
      return;
    }

    fetch(apiOrigin + "/api/s/" + encodeURIComponent(token) + "/web-eyetrack/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        viewport: { width: window.innerWidth || 1280, height: window.innerHeight || 720 },
        deviceType: window.innerWidth < 768 ? "mobile" : "desktop"
      })
    })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) {
        if (!data || !data.sessionId || !data.steps || !data.steps.length) return;
        state = {
          sessionId: data.sessionId,
          studyName: data.studyName || "Estudio Web",
          steps: data.steps,
          calibration: data.calibration || { points: 9 },
          calibrated: false,
          calibrationFit: null,
          validation: null,
          failedAttempts: 0,
          stepIndex: 0,
          stepEvents: [{
            stepId: data.steps[0].id,
            startedAtMs: 0,
            completedAtMs: null,
            completed: false,
            trigger: "manual"
          }]
        };
        saveState();
        openCalibrationModal();
      })
      .catch(function () {});
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootSession);
  } else {
    bootSession();
  }
})();
`;

export async function GET() {
  return new NextResponse(EMBED_SCRIPT, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
