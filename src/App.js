import { useState, useEffect, useRef, useCallback } from "react";

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const ROLES = [
  { id: "ceo",       label: "CEO",       icon: "👑", color: "#FFB800" },
  { id: "manager",   label: "Manager",   icon: "📋", color: "#00D4FF" },
  { id: "developer", label: "Developer", icon: "💻", color: "#7B61FF" },
  { id: "designer",  label: "Designer",  icon: "🎨", color: "#FF6B9D" },
  { id: "sales",     label: "Sales",     icon: "📈", color: "#00C896" },
  { id: "ops",       label: "Ops",       icon: "⚙️", color: "#FF8C42" },
  { id: "finance",   label: "Finance",   icon: "💰", color: "#A8E6CF" },
  { id: "hr",        label: "HR",        icon: "🤝", color: "#C9B1FF" },
];

const QUADRANTS = [
  { id: "urgent",    label: "Urgente",    sub: "Hacer YA",        icon: "🔥", color: "#FF3B3B" },
  { id: "important", label: "Importante", sub: "Planificar",      icon: "⭐", color: "#FFB800" },
  { id: "delegate",  label: "Delegar",    sub: "Asignar recurso", icon: "🤝", color: "#00C896" },
  { id: "eliminate", label: "Eliminar",   sub: "Sin valor real",  icon: "🗑️", color: "#4A4F5C" },
];

const STATUS_CYCLE = ["pending", "progress", "done"];
const STATUS_META  = {
  pending:  { label: "⏳ Pendiente",   cls: "sp" },
  progress: { label: "🔄 En Progreso", cls: "sr" },
  done:     { label: "✅ Listo",        cls: "sd" },
};

const QUOTES = [
  ["Si no estás fallando, no estás innovando lo suficiente.", "Elon Musk"],
  ["Trabaja como si el mundo dependiera de ello.", "Elon Musk"],
  ["La persistencia es muy importante. No te rindas a menos que te veas forzado.", "Elon Musk"],
  ["El tiempo es el recurso más escaso.", "Peter Drucker"],
  ["Haz lo más importante primero por la mañana.", "Mark Twain"],
  ["El foco es decir no a cien buenas ideas.", "Steve Jobs"],
  ["Mueve rápido y rompe cosas.", "Mark Zuckerberg"],
  ["Hazlo posible aunque todos digan que es imposible.", "Elon Musk"],
  ["Los grandes líderes delegan lo que pueden, y ejecutan lo que deben.", "Peter Drucker"],
  ["El único límite de nuestra realización de mañana son nuestras dudas de hoy.", "F.D. Roosevelt"],
];

const SESSION_OPTS = [
  { mins: 25,  label: "POMODORO · 25 MIN" },
  { mins: 52,  label: "ULTRADIAN · 52 MIN" },
  { mins: 90,  label: "DEEP WORK · 90 MIN" },
  { mins: 120, label: "BLOQUE MUSK · 2H"   },
];

const ALARM_TYPES = {
  inicio:   { label: "Inicio de Bloque", icon: "▶" },
  break:    { label: "Descanso",          icon: "☕" },
  revision: { label: "Revisión",          icon: "📊" },
  custom:   { label: "Personalizada",     icon: "🔔" },
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const uid  = () => Date.now() + Math.random();
const pad2 = n  => String(n).padStart(2, "0");

function useStorage(key, init) {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; }
    catch { return init; }
  });
  const set = useCallback(v => {
    setVal(prev => {
      const next = typeof v === "function" ? v(prev) : v;
      try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [key]);
  return [val, set];
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [tasks,      setTasks]      = useStorage("dw_tasks_v4",  { urgent:[], important:[], delegate:[], eliminate:[] });
  const [brainstorm, setBrainstorm] = useStorage("dw_brain_v4",  []);
  const [alarms,     setAlarms]     = useStorage("dw_alarms_v4", []);
  const [stats,      setStats]      = useStorage("dw_stats_v4",  { sessions:0, done:0, minutes:0 });
  const [energy,     setEnergy]     = useStorage("dw_energy_v4", 8);

  const [tab,           setTab]        = useState("matriz");
  const [activeRole,    setActiveRole] = useState(null);
  const [sessionIdx,    setSessionIdx] = useState(0);
  const [timerSecs,     setTimerSecs]  = useState(25 * 60);
  const [timerRunning,  setTimerRunning] = useState(false);
  const [currentTask,   setCurrentTask]  = useState(null);
  const [notifs,        setNotifs]       = useState([]);
  const [quote,         setQuote]        = useState(QUOTES[0]);
  const [dragId,        setDragId]       = useState(null);
  const [dragOver,      setDragOver]     = useState(null);
  const [showAlarmForm, setShowAlarmForm] = useState(false);
  const [moveCtx,       setMoveCtx]      = useState(null);
  const [installable,   setInstallable]  = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  const timerRef  = useRef(null);
  const alarmRef  = useRef(null);
  const totalSecs = SESSION_OPTS[sessionIdx].mins * 60;

  const [clock, setClock] = useState("");

  const pushNotif = useCallback((title, msg, type = "focus") => {
    const id = uid();
    setNotifs(n => [...n, { id, title, msg, type }]);
    setTimeout(() => setNotifs(n => n.filter(x => x.id !== id)), 5000);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setClock(new Date().toLocaleTimeString("es", { hour:"2-digit", minute:"2-digit", second:"2-digit" })), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => { setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]); }, []);

  // PWA install
  useEffect(() => {
    const handler = () => setInstallable(true);
    window.addEventListener("pwa-installable", handler);
    if (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone) {
      setInstallable(false);
    }
    return () => window.removeEventListener("pwa-installable", handler);
  }, []);

  const installApp = () => {
    if (installable && window.triggerInstall) {
      window.triggerInstall();
      setInstallable(false);
      return;
    }
    setShowInstallHelp(true);
  };

  // Timer
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setTimerSecs(s => {
          if (s <= 1) {
            clearInterval(timerRef.current);
            setTimerRunning(false);
            setStats(p => ({ ...p, sessions: p.sessions + 1, minutes: p.minutes + SESSION_OPTS[sessionIdx].mins }));
            pushNotif("✅ Sesión Completada", `${SESSION_OPTS[sessionIdx].mins} min de trabajo profundo.`, "focus");
            if (Notification.permission === "granted")
              new Notification("DEEP WORK OS", { body: "✅ Sesión completada. Descansa." });
            return 0;
          }
          if (s === 301) pushNotif("⚡ 5 minutos", "¡Recta final del bloque!", "focus");
          if (s === 901 && SESSION_OPTS[sessionIdx].mins >= 30) pushNotif("🕐 15 minutos restantes", "Entra en modo cierre.", "focus");
          return s - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [timerRunning, sessionIdx, setStats, pushNotif]);

  // Alarm check
  useEffect(() => {
    alarmRef.current = setInterval(() => {
      const now = new Date();
      const cur = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
      alarms.forEach(a => {
        if (a.active && a.time === cur) {
          pushNotif(`${a.icon} ${a.label}`, `Alarma: ${a.time}`, "alarm");
          if (Notification.permission === "granted")
            new Notification("⏰ " + a.label, { body: a.time, icon: "/icon-192.png" });
        }
      });
    }, 30000);
    return () => clearInterval(alarmRef.current);
  }, [alarms, pushNotif]);

  // Timer controls
  const toggleTimer = () => {
    if (!timerRunning && timerSecs === totalSecs)
      pushNotif("🚀 Sesión Iniciada", "Modo trabajo profundo activo. Elimina distracciones.", "focus");
    setTimerRunning(r => !r);
  };
  const resetTimer = () => { setTimerRunning(false); setTimerSecs(totalSecs); };
  const selectSession = idx => {
    if (timerRunning) { pushNotif("⚠️", "Resetea el timer primero.", "alarm"); return; }
    setSessionIdx(idx);
    setTimerSecs(SESSION_OPTS[idx].mins * 60);
  };

  // Tasks
  const addTask = (q, text, extra = {}) => {
    if (!text.trim()) return;
    const task = { id: uid(), text: text.trim(), done: false, role: activeRole, ...extra };
    if (q === "delegate") { task.resources = []; task.status = "pending"; }
    setTasks(prev => ({ ...prev, [q]: [...prev[q], task] }));
  };

  const updateTask = (q, id, patch) =>
    setTasks(prev => ({ ...prev, [q]: prev[q].map(t => t.id === id ? { ...t, ...patch } : t) }));

  const removeTask = (q, id) =>
    setTasks(prev => ({ ...prev, [q]: prev[q].filter(t => t.id !== id) }));

  const toggleDone = (q, id) => {
    const task = tasks[q].find(t => t.id === id);
    if (!task) return;
    const done = !task.done;
    updateTask(q, id, { done });
    setStats(p => ({ ...p, done: Math.max(0, p.done + (done ? 1 : -1)) }));
    if (done) pushNotif("✅ Completada", task.text.slice(0, 50), "focus");
  };

  const moveTask = (fromQ, id, toQ) => {
    const task = tasks[fromQ].find(t => t.id === id);
    if (!task) return;
    const updated = { ...task };
    if (toQ === "delegate" && !updated.resources) { updated.resources = []; updated.status = "pending"; }
    setTasks(prev => ({
      ...prev,
      [fromQ]: prev[fromQ].filter(t => t.id !== id),
      [toQ]:   [...prev[toQ], updated],
    }));
    setMoveCtx(null);
    pushNotif("↔ Movida", `→ ${toQ.toUpperCase()}`, "focus");
  };

  // Resources
  const addResource = (taskId, name) => {
    if (!name.trim()) return;
    setTasks(prev => ({
      ...prev,
      delegate: prev.delegate.map(t => t.id === taskId
        ? { ...t, resources: [...(t.resources || []), { id: uid(), name: name.trim() }] }
        : t)
    }));
  };

  const removeResource = (taskId, resId) => {
    setTasks(prev => ({
      ...prev,
      delegate: prev.delegate.map(t => t.id === taskId
        ? { ...t, resources: (t.resources || []).filter(r => r.id !== resId) }
        : t)
    }));
  };

  const cycleStatus = taskId => {
    setTasks(prev => ({
      ...prev,
      delegate: prev.delegate.map(t => {
        if (t.id !== taskId) return t;
        const cur = STATUS_CYCLE.indexOf(t.status || "pending");
        return { ...t, status: STATUS_CYCLE[(cur + 1) % STATUS_CYCLE.length] };
      })
    }));
  };

  // Brainstorm
  const addIdea   = text => setBrainstorm(prev => [...prev, ...text.split("\n").map(l => l.trim()).filter(Boolean).map(l => ({ id: uid(), text: l }))]);
  const removeIdea = id  => setBrainstorm(prev => prev.filter(b => b.id !== id));

  // Drag
  const onBrainDragStart = (e, id) => { setDragId(id); e.dataTransfer.effectAllowed = "move"; };
  const onQuadrantDrop   = q => {
    if (!dragId) return;
    const idea = brainstorm.find(b => b.id === dragId);
    if (!idea) return;
    removeIdea(dragId);
    addTask(q, idea.text);
    setDragId(null); setDragOver(null);
    pushNotif("↓ Clasificada", `"${idea.text.slice(0, 40)}" → ${q.toUpperCase()}`, "focus");
  };

  // Alarms
  const addAlarm    = (time, label, type) => {
    if (!time) { pushNotif("⚠️", "Selecciona una hora.", "alarm"); return; }
    setAlarms(prev => [...prev, { id: uid(), time, label: label || "Alarma", type, active: true, icon: ALARM_TYPES[type]?.icon || "🔔" }]);
    setShowAlarmForm(false);
    pushNotif("🔔 Alarma creada", `${time} — ${label || "Alarma"}`, "focus");
  };
  const toggleAlarm = id => setAlarms(prev => prev.map(a => a.id === id ? { ...a, active: !a.active } : a));
  const deleteAlarm = id => setAlarms(prev => prev.filter(a => a.id !== id));

  // Computed
  const allTasks     = Object.values(tasks).flat();
  const pendingCount = allTasks.filter(t => !t.done).length;
  const pct          = timerSecs / totalSecs * 100;
  const timerStr     = `${pad2(Math.floor(timerSecs / 60))}:${pad2(timerSecs % 60)}`;
  const timerUrgent  = timerSecs < 300 && timerSecs > 0;

  const commonProps = { tasks, roles: ROLES, onToggle: toggleDone, onDelete: removeTask, onFocus: (q, text) => setCurrentTask(`[${q.toUpperCase()}] ${text}`), onMove: (q, id) => setMoveCtx({ fromQ: q, id }), onCycleStatus: cycleStatus, onAddResource: addResource, onRemoveResource: removeResource };

  return (
    <div style={S.root} className="app-wrap">
      <GridBg />

      {/* NOTIFICATIONS */}
      <div style={S.notifArea}>
        {notifs.map(n => (
          <div key={n.id} className="notif" style={{ ...S.notif, borderLeftColor: n.type === "alarm" ? "#FF3B3B" : "#7B61FF" }}>
            <span style={{ fontSize: 15 }}>{n.type === "alarm" ? "🔔" : "⚡"}</span>
            <div style={{ flex: 1 }}>
              <div style={S.notifTitle}>{n.title}</div>
              <div style={S.notifMsg}>{n.msg}</div>
            </div>
            <button onClick={() => setNotifs(x => x.filter(i => i.id !== n.id))} style={S.iconBtn}>✕</button>
          </div>
        ))}
      </div>

      {/* HEADER */}
      <header style={S.header}>
        <div style={S.logo}>DEEP<span style={{ color: "#2a2f3a" }}>WORK</span> <span style={{ color: "#5A6072" }}>OS</span></div>
        <div style={S.headerRight}>
          <div className="status-dot" style={S.statusDot} />
          <div style={S.clock}>{clock}</div>
          <button style={{ ...S.btnPrimary, ...S.btnSm, fontSize: 11 }} onClick={installApp}>
            📲 Instalar
          </button>
          <button style={{ ...S.btnGhost, ...S.btnSm }} onClick={() => {
            if ("Notification" in window) Notification.requestPermission().then(p =>
              pushNotif(p === "granted" ? "🔔 Alertas activadas" : "⚠️ Sin permisos",
                p === "granted" ? "Notificaciones habilitadas." : "Permisos no concedidos.",
                p === "granted" ? "focus" : "alarm"));
          }}>🔔</button>
        </div>
      </header>

      <div style={S.app}>

        {/* BANNER */}
        <div style={S.banner}>
          <div>
            <div style={S.bannerTitle}>Modo Trabajo Profundo</div>
            <div style={S.bannerSub}>{SESSION_OPTS[sessionIdx].label}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ ...S.timerDisplay, color: timerUrgent ? "#FF3B3B" : "#00D4FF", textShadow: timerUrgent ? "0 0 20px rgba(255,59,59,.4)" : "0 0 20px rgba(0,212,255,.4)" }}>
                {timerStr}
              </div>
              <div style={S.progressBar}><div style={{ ...S.progressFill, width: pct + "%" }} /></div>
            </div>
            <div style={{ display: "flex", gap: 6, flexDirection: "column" }}>
              <button style={S.btnPrimary} onClick={toggleTimer}>{timerRunning ? "⏸ Pausar" : "▶ Iniciar"}</button>
              <button style={{ ...S.btnGhost, ...S.btnSm }} onClick={resetTimer}>↺ Reset</button>
            </div>
          </div>
          <div>
            <div style={S.label}>Duración</div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {SESSION_OPTS.map((o, i) => (
                <button key={i} onClick={() => selectSession(i)}
                  style={{ ...S.chip, ...(sessionIdx === i ? S.chipActive : {}) }}>
                  {o.mins < 60 ? o.mins + " min" : o.mins / 60 + " h"}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 7 }}>
              <span style={S.label}>ENERGÍA:</span>
              {Array.from({ length: 10 }, (_, i) => i + 1).map(i => (
                <div key={i} onClick={() => setEnergy(i)} style={{
                  width: 10, height: 18, borderRadius: 3, cursor: "pointer",
                  background: i <= energy ? (energy >= 7 ? "#00D4FF" : energy >= 4 ? "#FFB800" : "#FF3B3B") : "#1E232C"
                }} />
              ))}
            </div>
          </div>
        </div>

        {/* CURRENT TASK */}
        <div style={S.currentBox}>
          <div style={S.currentLabel}>▸ TAREA EN FOCO</div>
          <div style={S.currentText}>{currentTask || "Sin tarea activa — selecciona una para comenzar"}</div>
        </div>

        {/* ROLE BAR */}
        <div style={S.roleBar}>
          <div style={S.label}>ROL:</div>
          <button onClick={() => setActiveRole(null)}
            style={{ ...S.chip, ...(activeRole === null ? S.chipActive : {}) }}>
            🌐 Todos
          </button>
          {ROLES.map(r => (
            <button key={r.id} onClick={() => setActiveRole(activeRole === r.id ? null : r.id)}
              style={{ ...S.chip, ...(activeRole === r.id ? { background: r.color + "18", borderColor: r.color, color: r.color } : {}) }}>
              {r.icon} {r.label}
            </button>
          ))}
        </div>

        {/* TABS */}
        <div style={S.tabRow}>
          {[["matriz", "🗂 Matriz"], ["roles", "👥 Por Rol"], ["lluvia", "💡 Ideas"], ["config", "⚙️ Config"]].map(([id, lbl]) => (
            <button key={id} onClick={() => setTab(id)}
              style={{ ...S.tab, ...(tab === id ? S.tabActive : {}) }}>
              {lbl}
            </button>
          ))}
        </div>

        {/* ─── MATRIZ ─── */}
        {tab === "matriz" && (
          <div style={S.mainRow}>
            <div style={S.matrixGrid}>
              {QUADRANTS.map(q => (
                <QuadrantCard key={q.id} q={q}
                  tasks={tasks[q.id].filter(t => activeRole === null || t.role === activeRole)}
                  isDragOver={dragOver === q.id}
                  onDragOver={e => { e.preventDefault(); setDragOver(q.id); }}
                  onDragLeave={() => setDragOver(null)}
                  onDrop={() => onQuadrantDrop(q.id)}
                  onAdd={text => addTask(q.id, text)}
                  onToggle={id => toggleDone(q.id, id)}
                  onDelete={id => removeTask(q.id, id)}
                  onFocus={(id, text) => setCurrentTask(`[${q.id.toUpperCase()}] ${text}`)}
                  onMove={id => setMoveCtx({ fromQ: q.id, id })}
                  onAddResource={addResource} onRemoveResource={removeResource} onCycleStatus={cycleStatus}
                  roles={ROLES} activeRole={activeRole}
                />
              ))}
            </div>
            <div style={S.sidebar}>
              <StatsPanel stats={stats} pending={pendingCount} brain={brainstorm.length} />
              <AlarmsPanel alarms={alarms} showForm={showAlarmForm}
                onToggleForm={() => setShowAlarmForm(x => !x)}
                onAdd={addAlarm} onToggle={toggleAlarm} onDelete={deleteAlarm} />
              <AIPanel tasks={tasks} brainstorm={brainstorm} activeRole={activeRole} />
              <QuotePanel quote={quote} onNew={() => setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)])} />
            </div>
          </div>
        )}

        {/* ─── ROLES ─── */}
        {tab === "roles" && (
          <RolesView {...commonProps} />
        )}

        {/* ─── LLUVIA ─── */}
        {tab === "lluvia" && (
          <BrainstormView ideas={brainstorm} onAdd={addIdea} onDelete={removeIdea}
            onDragStart={onBrainDragStart} onDrop={onQuadrantDrop}
            dragOver={dragOver} setDragOver={setDragOver} dragId={dragId} />
        )}

        {/* ─── CONFIG ─── */}
        {tab === "config" && (
          <ConfigPanel stats={stats} installable={installable}
            onInstall={installApp}
            onClearTasks={() => { setTasks({ urgent:[], important:[], delegate:[], eliminate:[] }); pushNotif("🗑 Tareas borradas","Matriz limpiada.","alarm"); }}
            onClearBrain={() => { setBrainstorm([]); pushNotif("🗑 Ideas borradas","Lluvia limpiada.","alarm"); }}
            onResetStats={() => { setStats({ sessions:0, done:0, minutes:0 }); pushNotif("↺ Stats reseteadas","Estadísticas en cero.","focus"); }}
          />
        )}

        <div style={{ height: 40 }} />
      </div>

      {/* MOVE MODAL */}
      {moveCtx && (
        <div style={S.backdrop} onClick={() => setMoveCtx(null)}>
          <div style={S.modal} onClick={e => e.stopPropagation()}>
            <div style={S.modalTitle}>Mover Tarea</div>
            <div style={S.modalPreview}>{tasks[moveCtx.fromQ]?.find(t => t.id === moveCtx.id)?.text}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 14 }}>
              {QUADRANTS.map(q => (
                <button key={q.id} onClick={() => moveTask(moveCtx.fromQ, moveCtx.id, q.id)}
                  style={{ ...S.btnGhost, justifyContent: "center", color: q.color, borderColor: q.color + "44", background: q.color + "18", fontSize: 12 }}>
                  {q.icon} {q.label}
                </button>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <button style={{ ...S.btnGhost, ...S.btnSm }} onClick={() => setMoveCtx(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {showInstallHelp && (
        <InstallHelpModal installable={installable} onInstall={installApp} onClose={() => setShowInstallHelp(false)} />
      )}
    </div>
  );
}

// ─── QUADRANT CARD ────────────────────────────────────────────────────────────
function QuadrantCard({ q, tasks, isDragOver, onDragOver, onDragLeave, onDrop, onAdd, onToggle, onDelete, onFocus, onMove, onAddResource, onRemoveResource, onCycleStatus, roles }) {
  const [input, setInput] = useState("");
  return (
    <div style={{ ...S.quadrant, borderTopColor: q.color, ...(isDragOver ? { borderColor: "#00D4FF", boxShadow: "0 0 0 2px rgba(0,212,255,.15)" } : {}) }}
      onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
      <div style={S.qHeader}>
        <div style={{ ...S.qIcon, background: q.color + "22" }}>{q.icon}</div>
        <div style={{ flex: 1 }}>
          <div style={{ ...S.qLabel, color: q.color }}>{q.label}</div>
          <div style={S.qSub}>{q.sub}</div>
        </div>
        <div style={{ fontSize: 10, fontFamily: "JetBrains Mono,monospace", color: "#5A6072" }}>
          {tasks.filter(t => !t.done).length}/{tasks.length}
        </div>
      </div>

      {isDragOver && <div style={S.dropHint}>Suelta aquí →</div>}

      <div style={{ display: "flex", flexDirection: "column", gap: 5, flex: 1, overflowY: "auto" }}>
        {tasks.map(t =>
          q.id === "delegate"
            ? <DelegateTask key={t.id} task={t} roles={roles}
                onToggle={() => onToggle(t.id)} onDelete={() => onDelete(t.id)}
                onFocus={() => onFocus(t.id, t.text)} onMove={() => onMove(t.id)}
                onAddResource={name => onAddResource(t.id, name)}
                onRemoveResource={rid => onRemoveResource(t.id, rid)}
                onCycleStatus={() => onCycleStatus(t.id)} />
            : <TaskItem key={t.id} task={t} roles={roles}
                onToggle={() => onToggle(t.id)} onDelete={() => onDelete(t.id)}
                onFocus={() => onFocus(t.id, t.text)} onMove={() => onMove(t.id)} />
        )}
        {tasks.length === 0 && !isDragOver && (
          <div style={S.emptyHint}>Arrastra ideas aquí o escribe abajo</div>
        )}
      </div>

      <div style={{ display: "flex", gap: 5, marginTop: 8 }}>
        <input style={S.addInput} placeholder={`+ ${q.label}...`} value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { onAdd(input); setInput(""); } }} />
        <button style={S.addBtn} onClick={() => { onAdd(input); setInput(""); }}>+</button>
      </div>
    </div>
  );
}

// ─── TASK ITEM ────────────────────────────────────────────────────────────────
function TaskItem({ task, onToggle, onDelete, onFocus, onMove, roles }) {
  const role = roles.find(r => r.id === task.role);
  return (
    <div className="task-item" style={{ ...S.taskItem, opacity: task.done ? .45 : 1 }}>
      <div onClick={onToggle} style={{ ...S.check, background: task.done ? "#00D4FF" : "transparent", borderColor: task.done ? "#00D4FF" : "#1E232C" }} />
      <div style={{ flex: 1 }}>
        <div style={{ ...S.taskText, textDecoration: task.done ? "line-through" : "none" }}>{task.text}</div>
        {role && <span style={{ ...S.pill, background: role.color + "18", color: role.color, borderColor: role.color + "33" }}>{role.icon} {role.label}</span>}
      </div>
      <div className="task-actions" style={{ display: "flex", gap: 3, opacity: 0 }}>
        <button style={S.actBtn} onClick={onFocus}>🎯</button>
        <button style={S.actBtn} onClick={onMove}>↔</button>
        <button style={{ ...S.actBtn, color: "#FF3B3B" }} onClick={onDelete}>✕</button>
      </div>
    </div>
  );
}

// ─── DELEGATE TASK ────────────────────────────────────────────────────────────
function DelegateTask({ task, onToggle, onDelete, onFocus, onMove, onAddResource, onRemoveResource, onCycleStatus, roles }) {
  const [resInput, setResInput] = useState("");
  const sm   = STATUS_META[task.status || "pending"];
  const role = roles.find(r => r.id === task.role);
  const statusColors = { sp: { bg: "rgba(255,184,0,.1)", color: "#FFB800", border: "rgba(255,184,0,.25)" }, sr: { bg: "rgba(0,212,255,.1)", color: "#00D4FF", border: "rgba(0,212,255,.25)" }, sd: { bg: "rgba(0,200,150,.1)", color: "#00C896", border: "rgba(0,200,150,.25)" } };
  const sc = statusColors[sm.cls];
  return (
    <div className="delegate-task" style={{ ...S.taskItem, flexDirection: "column", alignItems: "stretch", opacity: task.done ? .45 : 1 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 7 }}>
        <div onClick={onToggle} style={{ ...S.check, marginTop: 2, background: task.done ? "#00C896" : "transparent", borderColor: task.done ? "#00C896" : "#1E232C" }} />
        <div style={{ flex: 1 }}>
          <div style={{ ...S.taskText, textDecoration: task.done ? "line-through" : "none" }}>{task.text}</div>
          {role && <span style={{ ...S.pill, background: role.color + "18", color: role.color, borderColor: role.color + "33", marginTop: 3 }}>{role.icon} {role.label}</span>}
        </div>
        <div className="task-actions" style={{ display: "flex", gap: 3, opacity: 0 }}>
          <button style={S.actBtn} onClick={onFocus}>🎯</button>
          <button style={S.actBtn} onClick={onMove}>↔</button>
          <button style={{ ...S.actBtn, color: "#FF3B3B" }} onClick={onDelete}>✕</button>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 6, flexWrap: "wrap" }}>
        <button onClick={onCycleStatus} style={{ padding: "2px 8px", borderRadius: 100, fontSize: 10, fontFamily: "JetBrains Mono,monospace", cursor: "pointer", border: `1px solid ${sc.border}`, background: sc.bg, color: sc.color }}>
          {sm.label}
        </button>
        {(task.resources || []).map(r => (
          <span key={r.id} style={S.resBadge}>
            👤 {r.name}
            <button onClick={() => onRemoveResource(r.id)} style={{ background: "none", border: "none", color: "rgba(0,200,150,.5)", cursor: "pointer", fontSize: 10, padding: "0 1px" }}>✕</button>
          </span>
        ))}
      </div>

      <div style={{ display: "flex", gap: 5, marginTop: 5 }}>
        <input style={{ flex: 1, background: "rgba(0,200,150,.05)", border: "1px solid rgba(0,200,150,.2)", borderRadius: 6, padding: "4px 8px", fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "#00C896", outline: "none" }}
          placeholder="Asignar a..." value={resInput} onChange={e => setResInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { onAddResource(resInput); setResInput(""); } }} />
        <button className="res-add-btn" onClick={() => { onAddResource(resInput); setResInput(""); }}
          style={{ background: "rgba(0,200,150,.12)", border: "1px solid rgba(0,200,150,.25)", color: "#00C896", borderRadius: 6, padding: "4px 9px", fontSize: 11, cursor: "pointer", fontFamily: "JetBrains Mono,monospace" }}>
          + Asignar
        </button>
      </div>
    </div>
  );
}

// ─── ROLES VIEW ───────────────────────────────────────────────────────────────
function RolesView({ tasks, roles, onToggle, onDelete, onFocus, onMove, onCycleStatus }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div style={S.label}>Tareas por persona / rol asignado</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 12, marginTop: 10 }}>
        {roles.map(role => {
          const roleTasks = Object.entries(tasks).flatMap(([q, arr]) =>
            arr.filter(t => t.role === role.id).map(t => ({ ...t, quadrant: q })));
          return (
            <div key={role.id} style={{ ...S.panel, borderTop: `2px solid ${role.color}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                <div style={{ ...S.qIcon, background: role.color + "22", fontSize: 16 }}>{role.icon}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, color: role.color }}>{role.label}</div>
                  <div style={{ fontSize: 10, fontFamily: "JetBrains Mono,monospace", color: "#5A6072" }}>
                    {roleTasks.filter(t => !t.done).length} pendientes · {roleTasks.filter(t => t.done).length} hechas
                  </div>
                </div>
              </div>

              {roleTasks.length === 0
                ? <div style={S.emptyHint}>Sin tareas asignadas a este rol</div>
                : roleTasks.map(t => {
                  const qMeta = QUADRANTS.find(q => q.id === t.quadrant);
                  const sm = STATUS_META[t.status || "pending"];
                  return (
                    <div key={t.id} className="task-item" style={{ ...S.taskItem, marginBottom: 5, opacity: t.done ? .45 : 1 }}>
                      <div onClick={() => onToggle(t.quadrant, t.id)}
                        style={{ ...S.check, background: t.done ? "#00D4FF" : "transparent", borderColor: t.done ? "#00D4FF" : "#1E232C" }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ ...S.taskText, textDecoration: t.done ? "line-through" : "none" }}>{t.text}</div>
                        <div style={{ display: "flex", gap: 5, marginTop: 3, flexWrap: "wrap", alignItems: "center" }}>
                          {qMeta && <span style={{ ...S.pill, background: qMeta.color + "18", color: qMeta.color, borderColor: qMeta.color + "33" }}>{qMeta.icon} {qMeta.label}</span>}
                          {t.quadrant === "delegate" && <>
                            <span style={{ ...S.pill, background: "rgba(0,200,150,.1)", color: "#00C896", borderColor: "rgba(0,200,150,.2)", cursor: "pointer" }} onClick={() => onCycleStatus(t.id)}>{sm.label}</span>
                            {(t.resources || []).map(r => <span key={r.id} style={S.resBadge}>👤 {r.name}</span>)}
                          </>}
                        </div>
                      </div>
                      <div className="task-actions" style={{ display: "flex", gap: 3, opacity: 0 }}>
                        <button style={S.actBtn} onClick={() => onFocus(t.quadrant, t.text)}>🎯</button>
                        <button style={S.actBtn} onClick={() => onMove(t.quadrant, t.id)}>↔</button>
                        <button style={{ ...S.actBtn, color: "#FF3B3B" }} onClick={() => onDelete(t.quadrant, t.id)}>✕</button>
                      </div>
                    </div>
                  );
                })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── BRAINSTORM VIEW ──────────────────────────────────────────────────────────
function BrainstormView({ ideas, onAdd, onDelete, onDragStart, onDrop, dragOver, setDragOver, dragId }) {
  const [input, setInput] = useState("");
  const submit = () => { if (input.trim()) { onAdd(input); setInput(""); } };
  return (
    <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
      <div style={S.panel}>
        <div style={S.panelTitle}>💡 Lluvia de Ideas</div>
        <textarea style={{ width: "100%", background: "#161A20", border: "1px solid #1E232C", borderRadius: 8, padding: "8px 10px", fontFamily: "Space Grotesk,sans-serif", fontSize: 12, color: "#E8ECF2", outline: "none", resize: "vertical", minHeight: 80 }}
          placeholder="Escribe ideas (una por línea)&#10;Enter para agregar"
          value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }} />
        <button style={{ ...S.btnPrimary, width: "100%", justifyContent: "center", marginTop: 8 }} onClick={submit}>+ Agregar ideas</button>
        <div style={{ fontSize: 11, fontFamily: "JetBrains Mono,monospace", color: "#5A6072", textAlign: "center", margin: "8px 0" }}>
          {ideas.length} ideas sin clasificar
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 360, overflowY: "auto" }}>
          {ideas.map(idea => (
            <div key={idea.id} draggable onDragStart={e => onDragStart(e, idea.id)}
              className="brain-card"
              style={{ background: "#161A20", border: "1px solid #1E232C", borderRadius: 8, padding: "8px 10px", display: "flex", alignItems: "center", gap: 7, cursor: "grab", opacity: dragId === idea.id ? .4 : 1 }}>
              <span style={{ color: "#5A6072" }}>⠿</span>
              <span style={{ flex: 1, fontSize: 12 }}>{idea.text}</span>
              <button onClick={() => onDelete(idea.id)} style={{ background: "none", border: "none", color: "#5A6072", cursor: "pointer", fontSize: 12 }}>✕</button>
            </div>
          ))}
          {ideas.length === 0 && <div style={S.emptyHint}>Agrega ideas y arrástralas a los cuadrantes →</div>}
        </div>
      </div>

      <div>
        <div style={S.label}>🗂 Arrastra hacia la Matriz</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10 }}>
          {QUADRANTS.map(q => (
            <div key={q.id}
              onDragOver={e => { e.preventDefault(); setDragOver(q.id); }}
              onDragLeave={() => setDragOver(null)}
              onDrop={() => { onDrop(q.id); setDragOver(null); }}
              style={{ border: `2px dashed ${dragOver === q.id ? q.color : "#1E232C"}`, borderRadius: 12, minHeight: 140, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transition: "all .2s", padding: 16, background: dragOver === q.id ? q.color + "0A" : "transparent" }}>
              <div style={{ fontSize: 24, marginBottom: 6 }}>{q.icon}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: dragOver === q.id ? q.color : "#5A6072" }}>{q.label}</div>
              <div style={{ fontSize: 10, fontFamily: "JetBrains Mono,monospace", color: "#5A6072", marginTop: 2 }}>{q.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── STATS ────────────────────────────────────────────────────────────────────
function StatsPanel({ stats, pending, brain }) {
  return (
    <div style={S.panel}>
      <div style={S.panelTitle}>Progreso</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 7 }}>
        {[["Sesiones", stats.sessions], ["Completadas", stats.done], ["Minutos", stats.minutes], ["Pendientes", pending], ["Sin clasificar", brain]].map(([l, v]) => (
          <div key={l} style={{ background: "#161A20", border: "1px solid #1E232C", borderRadius: 8, padding: 10, textAlign: "center" }}>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 20, fontWeight: 600, color: "#00D4FF" }}>{v}</div>
            <div style={{ fontSize: 10, color: "#5A6072", fontFamily: "JetBrains Mono,monospace", textTransform: "uppercase", marginTop: 2 }}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── ALARMS ───────────────────────────────────────────────────────────────────
function AlarmsPanel({ alarms, showForm, onToggleForm, onAdd, onToggle, onDelete }) {
  const [time, setTime]   = useState("");
  const [label, setLabel] = useState("");
  const [type, setType]   = useState("inicio");
  return (
    <div style={S.panel}>
      <div style={{ ...S.panelTitle, display: "flex", justifyContent: "space-between" }}>
        Alarmas
        <button onClick={onToggleForm} style={{ ...S.btnGhost, ...S.btnSm, fontSize: 10, padding: "3px 9px", color: "#00D4FF", borderColor: "#00D4FF44" }}>+ AGREGAR</button>
      </div>
      {alarms.length === 0 && !showForm && <div style={{ fontSize: 11, color: "#5A6072", fontFamily: "JetBrains Mono,monospace", textAlign: "center", padding: "8px 0" }}>Sin alarmas</div>}
      {[...alarms].sort((a, b) => a.time.localeCompare(b.time)).map(alarm => (
        <div key={alarm.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 9px", border: "1px solid #1E232C", borderRadius: 8, background: "#161A20", marginBottom: 5 }}>
          <span style={{ fontSize: 14 }}>{alarm.icon}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 14, fontWeight: 600, color: "#00D4FF" }}>{alarm.time}</div>
            <div style={{ fontSize: 11, color: "#E8ECF2" }}>{alarm.label}</div>
          </div>
          <div onClick={() => onToggle(alarm.id)} style={{ width: 30, height: 17, background: alarm.active ? "#00D4FF" : "#1E232C", borderRadius: 100, cursor: "pointer", position: "relative" }}>
            <div style={{ position: "absolute", width: 11, height: 11, background: "white", borderRadius: "50%", top: 3, left: alarm.active ? 16 : 3, transition: "left .2s" }} />
          </div>
          <button onClick={() => onDelete(alarm.id)} style={{ background: "none", border: "none", color: "#5A6072", cursor: "pointer", fontSize: 13 }}>✕</button>
        </div>
      ))}
      {showForm && (
        <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            <input type="time" style={S.formInput} value={time} onChange={e => setTime(e.target.value)} />
            <input style={S.formInput} placeholder="Etiqueta..." value={label} onChange={e => setLabel(e.target.value)} />
          </div>
          <select style={S.formInput} value={type} onChange={e => setType(e.target.value)}>
            {Object.entries(ALARM_TYPES).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
          </select>
          <button style={{ ...S.btnPrimary, justifyContent: "center" }} onClick={() => { onAdd(time, label, type); setTime(""); setLabel(""); }}>
            Crear Alarma
          </button>
        </div>
      )}
    </div>
  );
}

// ─── AI ───────────────────────────────────────────────────────────────────────
function AIPanel({ tasks, brainstorm, activeRole }) {
  const [input, setInput]   = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const ask = async () => {
    if (!input.trim()) return;
    setLoading(true); setOutput("");
    const taskSummary = Object.entries(tasks).map(([q, arr]) => `${q.toUpperCase()}: ${arr.filter(t => !t.done).map(t => t.text).join(", ") || "ninguna"}`).join("\n");
    const brainSummary = brainstorm.map(b => b.text).join(", ") || "ninguna";
    const prompt = `Eres un agente de productividad con la mentalidad de Elon Musk: brutal, directo, orientado a impacto máximo.\n\nRol activo: ${activeRole || "Todos"}\nIDEAS SIN CLASIFICAR: ${brainSummary}\nTAREAS:\n${taskSummary}\n\nPregunta: "${input}"\n\nResponde en máximo 4 oraciones en español. Cero excusas.`;
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1000, messages: [{ role: "user", content: prompt }] }) });
      const d = await r.json();
      setOutput(d.content?.map(b => b.text || "").join("") || "Sin respuesta.");
    } catch { setOutput("Error de conexión."); }
    setLoading(false); setInput("");
  };
  return (
    <div style={S.panel}>
      <div style={S.panelTitle}>Agente IA · Musk Mode</div>
      <textarea style={{ ...S.addInput, width: "100%", height: 50, resize: "none", fontSize: 11, padding: 7 }}
        placeholder="¿En qué necesitas enfoque?" value={input} onChange={e => setInput(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } }} />
      <button style={{ ...S.btnGhost, ...S.btnSm, width: "100%", marginTop: 6, justifyContent: "center" }} onClick={ask}>
        {loading ? "⏳ Pensando..." : "⚡ Consultar Agente"}
      </button>
      {output && <div style={{ background: "#161A20", border: "1px solid #1E232C", borderRadius: 8, padding: 10, fontFamily: "JetBrains Mono,monospace", fontSize: 11, color: "#5A6072", lineHeight: 1.7, minHeight: 60, maxHeight: 140, overflowY: "auto", whiteSpace: "pre-wrap", marginTop: 7 }}>{output}</div>}
    </div>
  );
}

// ─── QUOTE ────────────────────────────────────────────────────────────────────
function QuotePanel({ quote, onNew }) {
  return (
    <div style={S.panel}>
      <div style={S.panelTitle}>Mentalidad</div>
      <div style={{ borderLeft: "2px solid #7B61FF", padding: "7px 11px", background: "rgba(123,97,255,.05)", borderRadius: "0 8px 8px 0", fontSize: 11, color: "#5A6072", lineHeight: 1.6, fontStyle: "italic" }}>
        "{quote[0]}"
        <div style={{ fontFamily: "JetBrains Mono,monospace", fontSize: 10, color: "#7B61FF", marginTop: 5, fontStyle: "normal", letterSpacing: "0.08em" }}>— {quote[1]}</div>
      </div>
      <button style={{ ...S.btnGhost, ...S.btnSm, width: "100%", marginTop: 8, justifyContent: "center" }} onClick={onNew}>↻ Nueva cita</button>
    </div>
  );
}

// ─── CONFIG ───────────────────────────────────────────────────────────────────
function ConfigPanel({ stats, installable, onInstall, onClearTasks, onClearBrain, onResetStats }) {
  return (
    <div style={{ marginTop: 12, maxWidth: 500 }}>
      <div style={S.panelTitle}>Configuración y datos</div>

      <div style={{ ...S.panel, marginBottom: 12, borderColor: "rgba(0,212,255,.3)" }}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>📲 Instalar como App</div>
        <div style={{ fontSize: 12, color: "#5A6072", marginBottom: 10 }}>
          Instala Deep Work OS en Android desde Chrome con el botón automático o desde el menú del navegador.
        </div>
        <button style={{ ...S.btnPrimary, width: "100%", justifyContent: "center" }} onClick={onInstall}>
          {installable ? "Instalar en este dispositivo" : "Ver instrucciones de instalación"}
        </button>
      </div>

      <div style={S.panel}>
        <div style={{ fontWeight: 600, marginBottom: 12 }}>📊 Estadísticas actuales</div>
        <div style={{ fontSize: 12, color: "#5A6072", fontFamily: "JetBrains Mono,monospace", lineHeight: 2 }}>
          Sesiones completadas: {stats.sessions}<br />
          Tareas hechas: {stats.done}<br />
          Minutos de foco: {stats.minutes}
        </div>
      </div>

      <div style={{ ...S.panel, marginTop: 12 }}>
        <div style={{ fontWeight: 600, marginBottom: 12 }}>🗑 Limpiar datos</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <button style={{ ...S.btnGhost, justifyContent: "center", color: "#FFB800", borderColor: "#FFB80044" }} onClick={onClearTasks}>Limpiar todas las tareas de la matriz</button>
          <button style={{ ...S.btnGhost, justifyContent: "center", color: "#FFB800", borderColor: "#FFB80044" }} onClick={onClearBrain}>Limpiar lluvia de ideas</button>
          <button style={{ ...S.btnGhost, justifyContent: "center", color: "#FF3B3B", borderColor: "#FF3B3B44" }} onClick={onResetStats}>Resetear estadísticas</button>
        </div>
      </div>

      <div style={{ ...S.panel, marginTop: 12 }}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>🔗 Compartir la app</div>
        <div style={{ fontSize: 12, color: "#5A6072", lineHeight: 1.7 }}>
          Para compartir Deep Work OS con tu equipo, publica el proyecto en Netlify y comparte la URL. Todos pueden acceder desde cualquier navegador o instalarla como app en sus dispositivos.
        </div>
      </div>
    </div>
  );
}

function InstallHelpModal({ installable, onInstall, onClose }) {
  return (
    <div style={S.backdrop} onClick={onClose}>
      <div style={S.modal} onClick={e => e.stopPropagation()}>
        <div style={S.modalTitle}>Instalar Deep Work OS</div>
        <div style={{ fontSize: 12, color: "#5A6072", lineHeight: 1.7 }}>
          En Android no se descarga un APK. Se instala como app web desde Chrome:
        </div>
        <ol style={{ margin: "12px 0", paddingLeft: 20, fontSize: 12, color: "#E8ECF2", lineHeight: 1.8 }}>
          <li>Abre esta página en Chrome para Android.</li>
          <li>Toca el menú de tres puntos.</li>
          <li>Elige “Instalar app” o “Agregar a la pantalla principal”.</li>
          <li>Confirma y abre Deep Work OS desde el icono nuevo.</li>
        </ol>
        <div style={{ fontSize: 11, color: "#5A6072", lineHeight: 1.6, marginBottom: 14 }}>
          Si Chrome muestra el aviso automático, usa el botón de instalación. Si no aparece, usa el menú del navegador.
        </div>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
          <button style={{ ...S.btnGhost, ...S.btnSm }} onClick={onClose}>Cerrar</button>
          {installable && (
            <button style={{ ...S.btnPrimary, ...S.btnSm }} onClick={onInstall}>Instalar ahora</button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── GRID BG ──────────────────────────────────────────────────────────────────
function GridBg() {
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0, backgroundImage: "linear-gradient(rgba(0,212,255,.012) 1px,transparent 1px),linear-gradient(90deg,rgba(0,212,255,.012) 1px,transparent 1px)", backgroundSize: "40px 40px" }} />
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const S = {
  root:        { background: "#08090B", color: "#E8ECF2", fontFamily: "'Space Grotesk',sans-serif", minHeight: "100vh", overflowX: "hidden" },
  header:      { position: "fixed", top: 0, left: 0, right: 0, height: 56, background: "rgba(8,9,11,.93)", borderBottom: "1px solid #1E232C", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", zIndex: 200, backdropFilter: "blur(12px)" },
  logo:        { fontFamily: "JetBrains Mono,monospace", fontSize: 14, fontWeight: 700, letterSpacing: "0.15em", color: "#00D4FF", textTransform: "uppercase" },
  headerRight: { display: "flex", alignItems: "center", gap: 10 },
  statusDot:   { width: 8, height: 8, borderRadius: "50%", background: "#00C896", boxShadow: "0 0 8px #00C896", flexShrink: 0 },
  clock:       { fontFamily: "JetBrains Mono,monospace", fontSize: 12, color: "#5A6072" },
  app:         { position: "relative", zIndex: 1, paddingTop: 56, maxWidth: 1480, margin: "0 auto", padding: "56px 14px 0" },
  banner:      { marginTop: 16, background: "linear-gradient(135deg,rgba(0,212,255,.06),rgba(123,97,255,.06))", border: "1px solid rgba(0,212,255,.2)", borderRadius: 12, padding: "16px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, flexWrap: "wrap" },
  bannerTitle: { fontSize: 18, fontWeight: 700, letterSpacing: "-.02em" },
  bannerSub:   { fontSize: 11, color: "#5A6072", marginTop: 3, fontFamily: "JetBrains Mono,monospace" },
  timerDisplay:{ fontFamily: "JetBrains Mono,monospace", fontSize: 38, fontWeight: 600, letterSpacing: "-.02em", minWidth: 140, textAlign: "center" },
  progressBar: { height: 3, background: "#1E232C", borderRadius: 100, overflow: "hidden", marginTop: 6 },
  progressFill:{ height: "100%", background: "linear-gradient(90deg,#00D4FF,#7B61FF)", borderRadius: 100, transition: "width 1s linear" },
  currentBox:  { background: "linear-gradient(135deg,rgba(0,212,255,.04),rgba(123,97,255,.04))", border: "1px solid rgba(0,212,255,.14)", borderRadius: 10, padding: "9px 14px", marginTop: 10 },
  currentLabel:{ fontSize: 10, fontFamily: "JetBrains Mono,monospace", color: "#00D4FF", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 2 },
  currentText: { fontSize: 13, fontWeight: 500 },
  roleBar:     { display: "flex", alignItems: "center", gap: 6, marginTop: 10, flexWrap: "wrap", padding: "9px 12px", background: "#0F1115", border: "1px solid #1E232C", borderRadius: 10 },
  tabRow:      { display: "flex", gap: 2, marginTop: 10, borderBottom: "1px solid #1E232C" },
  tab:         { padding: "7px 16px", fontSize: 12, fontWeight: 500, cursor: "pointer", border: "none", background: "transparent", color: "#5A6072", borderBottom: "2px solid transparent", transition: "all .15s" },
  tabActive:   { color: "#00D4FF", borderBottomColor: "#00D4FF" },
  mainRow:     { display: "grid", gridTemplateColumns: "1fr 290px", gap: 12, marginTop: 12 },
  matrixGrid:  { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  quadrant:    { background: "#0F1115", border: "1px solid #1E232C", borderTop: "2px solid #1E232C", borderRadius: 12, padding: 13, minHeight: 220, display: "flex", flexDirection: "column", transition: "border-color .2s, box-shadow .2s" },
  qHeader:     { display: "flex", alignItems: "center", gap: 7, marginBottom: 9 },
  qIcon:       { width: 25, height: 25, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, flexShrink: 0 },
  qLabel:      { fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase" },
  qSub:        { fontSize: 10, color: "#5A6072", fontFamily: "JetBrains Mono,monospace" },
  dropHint:    { border: "2px dashed #00D4FF", borderRadius: 8, padding: 8, textAlign: "center", fontSize: 11, fontFamily: "JetBrains Mono,monospace", color: "#00D4FF", background: "rgba(0,212,255,.04)", marginBottom: 6 },
  emptyHint:   { fontSize: 11, fontFamily: "JetBrains Mono,monospace", color: "#5A6072", textAlign: "center", padding: "14px 8px", opacity: .6 },
  taskItem:    { display: "flex", alignItems: "flex-start", gap: 7, padding: "7px 9px", background: "#161A20", border: "1px solid #1E232C", borderRadius: 8, fontSize: 12, transition: "border-color .15s", position: "relative" },
  check:       { width: 15, height: 15, borderRadius: "50%", border: "1.5px solid #1E232C", flexShrink: 0, marginTop: 1, cursor: "pointer", transition: "all .15s" },
  taskText:    { lineHeight: 1.4, color: "#E8ECF2", fontSize: 12 },
  actBtn:      { width: 19, height: 19, borderRadius: 4, border: "none", background: "transparent", color: "#5A6072", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, flexShrink: 0 },
  pill:        { display: "inline-flex", alignItems: "center", gap: 3, padding: "1px 6px", borderRadius: 100, fontSize: 10, fontFamily: "JetBrains Mono,monospace", border: "1px solid transparent" },
  resBadge:    { display: "inline-flex", alignItems: "center", gap: 4, background: "rgba(0,200,150,.1)", border: "1px solid rgba(0,200,150,.2)", borderRadius: 100, padding: "2px 7px", fontSize: 10, fontFamily: "JetBrains Mono,monospace", color: "#00C896" },
  addInput:    { flex: 1, background: "#161A20", border: "1px solid #1E232C", borderRadius: 8, padding: "6px 9px", fontFamily: "Space Grotesk,sans-serif", fontSize: 11, color: "#E8ECF2", outline: "none" },
  addBtn:      { width: 27, height: 27, borderRadius: 7, background: "rgba(0,212,255,.1)", border: "1px solid rgba(0,212,255,.25)", color: "#00D4FF", cursor: "pointer", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  sidebar:     { display: "flex", flexDirection: "column", gap: 10 },
  panel:       { background: "#0F1115", border: "1px solid #1E232C", borderRadius: 12, padding: 13 },
  panelTitle:  { fontSize: 10, fontFamily: "JetBrains Mono,monospace", letterSpacing: "0.12em", color: "#5A6072", textTransform: "uppercase", marginBottom: 9 },
  formInput:   { width: "100%", background: "#161A20", border: "1px solid #1E232C", borderRadius: 8, padding: "6px 9px", fontFamily: "Space Grotesk,sans-serif", fontSize: 11, color: "#E8ECF2", outline: "none" },
  notifArea:   { position: "fixed", top: 64, right: 12, display: "flex", flexDirection: "column", gap: 6, zIndex: 999, width: 280 },
  notif:       { background: "#0F1115", border: "1px solid #1E232C", borderLeft: "3px solid #00D4FF", borderRadius: 10, padding: "9px 11px", fontSize: 12, display: "flex", alignItems: "flex-start", gap: 8, boxShadow: "0 8px 24px rgba(0,0,0,.4)" },
  notifTitle:  { fontWeight: 600, marginBottom: 2, fontSize: 12 },
  notifMsg:    { color: "#5A6072", fontSize: 11 },
  iconBtn:     { background: "none", border: "none", color: "#5A6072", cursor: "pointer", fontSize: 13 },
  backdrop:    { position: "fixed", inset: 0, background: "rgba(0,0,0,.7)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)" },
  modal:       { background: "#0F1115", border: "1px solid #1E232C", borderRadius: 14, padding: 22, width: 350, maxWidth: "95vw" },
  modalTitle:  { fontSize: 15, fontWeight: 600, marginBottom: 10 },
  modalPreview:{ fontSize: 13, color: "#E8ECF2", background: "#161A20", padding: 9, borderRadius: 8, border: "1px solid #1E232C" },
  btnPrimary:  { background: "#00D4FF", color: "#000", padding: "7px 14px", borderRadius: 8, fontFamily: "Space Grotesk,sans-serif", fontSize: 12, fontWeight: 600, cursor: "pointer", border: "none", display: "inline-flex", alignItems: "center", gap: 5, transition: "all .15s" },
  btnGhost:    { background: "#161A20", color: "#E8ECF2", padding: "7px 14px", borderRadius: 8, fontFamily: "Space Grotesk,sans-serif", fontSize: 12, fontWeight: 500, cursor: "pointer", border: "1px solid #1E232C", display: "inline-flex", alignItems: "center", gap: 5, transition: "all .15s" },
  btnSm:       { padding: "5px 10px", fontSize: 11 },
  label:       { fontSize: 10, fontFamily: "JetBrains Mono,monospace", color: "#5A6072", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 },
  chip:        { padding: "4px 11px", borderRadius: 100, fontSize: 11, fontFamily: "JetBrains Mono,monospace", fontWeight: 500, cursor: "pointer", border: "1px solid #1E232C", background: "#161A20", color: "#5A6072", transition: "all .15s" },
  chipActive:  { background: "rgba(0,212,255,.1)", borderColor: "#00D4FF", color: "#00D4FF" },
};
