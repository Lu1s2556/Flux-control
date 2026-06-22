const BASE_URL = 'http://localhost:9091/api/flags';

const estado = {
  banderas: [],
  entornos: new Set(['v1.0.0', 'DEV', 'PROD']),
  entornoActivo: document.getElementById('currentEnv') ? document.getElementById('currentEnv').value : 'v1.0.0',
  metricas: [],
  auditoria: []
};

// ── Referencias DOM ────────────────────────────────────────────────
const cuerpoTabla      = document.querySelector('#flagsTable tbody');
const elTotalFlags     = document.getElementById('totalFlags');
const elFlagsActivos   = document.getElementById('activeFlags');
const modal            = document.getElementById('modal');
const formulario       = document.getElementById('flagForm');
const envSelector      = document.getElementById('currentEnv');

// Fetch Utility
async function api(ruta, opciones = {}) {
  try {
    const res = await fetch(`${BASE_URL}${ruta}`, {
      headers: { 'Content-Type': 'application/json' },
      ...opciones
    });
    if (!res.ok) throw new Error(await res.text());
    if (res.status === 204) return null;
    return await res.json();
  } catch (error) {
    console.error('API Error:', error);
    alert(`Error: ${error.message}`);
    return null;
  }
}

// ── Carga de Datos ─────────────────────────────────────────────────
async function cargarDatos() {
  const flags = await api('');
  if (flags) {
    const dataExport = await api('/export');
    if (dataExport) {
      dataExport.forEach(f => {
        if (f.entornos) Object.keys(f.entornos).forEach(e => estado.entornos.add(e));
      });
      actualizarSelectorEntornos();
    }

    const envStates = await api(`/entornos/${estado.entornoActivo}`);
    if (envStates) {
      estado.banderas = flags.map(f => {
        const state = envStates.find(s => s.flag.id === f.id);
        return { ...f, envState: state };
      });
      renderizarTabla();
      renderizarTarjetas();
    }
  }
}

function actualizarSelectorEntornos() {
  const optionsHTML = Array.from(estado.entornos).map(e => `<option value="${e}">${e}</option>`).join('');
  if (envSelector.innerHTML !== optionsHTML) {
    const actual = estado.entornoActivo;
    envSelector.innerHTML = optionsHTML;
    if (estado.entornos.has(actual)) {
      envSelector.value = actual;
    }
  }
}

async function cargarMetricas() {
  const metricas = await api('/metricas/resumen?horas=24');
  if (metricas) {
    estado.metricas = metricas;
    const tbody = document.getElementById('metricsTableBody');
    tbody.innerHTML = '';
    metricas.forEach(m => {
      const tasa = m.evaluaciones > 0 ? Math.round((m.activaciones / m.evaluaciones) * 100) : 0;
      tbody.innerHTML += `<tr>
        <td>${m.flagClave}</td>
        <td>${m.evaluaciones}</td>
        <td>${m.activaciones}</td>
        <td>${tasa}%</td>
      </tr>`;
    });
  }
}

async function cargarAuditoria() {
  const audit = await api('/auditoria');
  if (audit) {
    estado.auditoria = audit;
    const tbody = document.getElementById('auditTableBody');
    tbody.innerHTML = '';
    audit.forEach(a => {
      tbody.innerHTML += `<tr>
        <td>${new Date(a.fecha).toLocaleString()}</td>
        <td>${a.flagClave}</td>
        <td>${a.accion}</td>
        <td>${a.entorno || '-'}</td>
        <td>${a.detalle || ''}</td>
      </tr>`;
    });
  }
}

// ── Renderizado Principal ──────────────────────────────────────────
function renderizarTarjetas() {
  elTotalFlags.textContent = estado.banderas.length;
  elFlagsActivos.textContent = estado.banderas.filter(b => b.envState && b.envState.activo).length;
}

function crearSwitch(bandera) {
  const isActivo = bandera.envState ? bandera.envState.activo : false;
  const div = document.createElement('div');
  div.className = 'switch' + (isActivo ? ' on' : '');
  div.innerHTML = `<span class="knob"></span><span class="state-label">${isActivo ? 'ON' : 'OFF'}</span>`;
  
  div.onclick = async () => {
    const payload = {
      activo: !isActivo,
      estrategia: bandera.envState ? bandera.envState.estrategia : bandera.estrategia,
      porcentajeRollout: bandera.envState ? bandera.envState.porcentajeRollout : bandera.porcentajeRollout,
      reglaPais: bandera.envState ? bandera.envState.reglaPais : bandera.reglaPais,
      reglaRol: bandera.envState ? bandera.envState.reglaRol : bandera.reglaRol
    };
    await api(`/${bandera.id}/entornos/${estado.entornoActivo}`, {
      method: 'PUT', body: JSON.stringify(payload)
    });
    cargarDatos();
  };
  return div;
}

function renderizarTabla() {
  cuerpoTabla.innerHTML = '';
  estado.banderas.forEach(b => {
    const isActivo = b.envState ? b.envState.activo : false;
    const estrategia = b.envState ? b.envState.estrategia : b.estrategia;
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${b.clave}</td>
      <td><strong>${b.nombre}</strong><br><small>${b.descripcion || ''}</small></td>
      <td>${estrategia}</td>
      <td class="estado-cell"></td>
      <td>
        <button class="action-edit" onclick="editar(${b.id})">Editar</button>
        <button class="action-btn" onclick="eliminar(${b.id})">Eliminar</button>
      </td>
    `;
    tr.querySelector('.estado-cell').appendChild(crearSwitch(b));
    cuerpoTabla.appendChild(tr);
  });
}

window.editar = (id) => {
  const b = estado.banderas.find(f => f.id === id);
  if (!b) return;
  document.getElementById('flagId').value = b.id;
  document.getElementById('flagKey').value = b.clave;
  document.getElementById('flagKey').readOnly = true;
  document.getElementById('flagName').value = b.nombre;
  document.getElementById('flagDesc').value = b.descripcion || '';
  
  const strategy = b.envState ? b.envState.estrategia : b.estrategia;
  document.getElementById('flagStrategy').value = strategy;
  document.getElementById('flagPercent').value = b.envState ? (b.envState.porcentajeRollout || '') : (b.porcentajeRollout || '');
  document.getElementById('flagCountry').value = b.envState ? (b.envState.reglaPais || '') : (b.reglaPais || '');
  document.getElementById('flagRole').value = b.envState ? (b.envState.reglaRol || '') : (b.reglaRol || '');
  
  actualizarCamposExtra();
  modal.classList.remove('hidden');
};

window.eliminar = async (id) => {
  if (confirm('¿Eliminar esta bandera de todos los entornos?')) {
    await api(`/${id}`, { method: 'DELETE' });
    cargarDatos();
  }
};

// ── Formulario y Modal ─────────────────────────────────────────────
document.getElementById('newFlagBtn').onclick = () => {
  formulario.reset();
  document.getElementById('flagId').value = '';
  document.getElementById('flagKey').readOnly = false;
  actualizarCamposExtra();
  modal.classList.remove('hidden');
};

document.getElementById('cancelBtn').onclick = () => modal.classList.add('hidden');

function actualizarCamposExtra() {
  const s = document.getElementById('flagStrategy').value;
  document.getElementById('lblPorcentaje').classList.toggle('hidden', s !== 'porcentual');
  document.getElementById('lblPais').classList.toggle('hidden', s === 'global');
  document.getElementById('lblRol').classList.toggle('hidden', s === 'global');
  document.getElementById('extraFields').classList.toggle('hidden', s === 'global');
}
document.getElementById('flagStrategy').onchange = actualizarCamposExtra;

formulario.onsubmit = async (e) => {
  e.preventDefault();
  const id = document.getElementById('flagId').value;
  const isEnvUpdate = !!id;

  const basePayload = {
    clave: document.getElementById('flagKey').value,
    nombre: document.getElementById('flagName').value,
    descripcion: document.getElementById('flagDesc').value,
    estrategia: document.getElementById('flagStrategy').value,
    porcentajeRollout: document.getElementById('flagPercent').value || null,
    reglaPais: document.getElementById('flagCountry').value || null,
    reglaRol: document.getElementById('flagRole').value || null
  };

  if (isEnvUpdate) {
    const bandera = estado.banderas.find(b => String(b.id) === id);
    await api(`/${id}`, { method: 'PUT', body: JSON.stringify({...bandera, ...basePayload}) });
    basePayload.activo = bandera.envState ? bandera.envState.activo : false;
    await api(`/${id}/entornos/${estado.entornoActivo}`, { method: 'PUT', body: JSON.stringify(basePayload) });
  } else {
    basePayload.activo = false;
    await api('', { method: 'POST', body: JSON.stringify(basePayload) });
  }
  
  modal.classList.add('hidden');
  cargarDatos();
};

// ── Entorno Selector ───────────────────────────────────────────────
envSelector.onchange = () => {
  estado.entornoActivo = envSelector.value;
  cargarDatos();
};

// ── Export / Import ────────────────────────────────────────────────
document.getElementById('exportBtn').onclick = async () => {
  const data = await api('/export');
  if (data) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'featureflux-config.json';
    a.click();
  }
};

const fileInput = document.getElementById('fileInput');
document.getElementById('importBtn').onclick = () => fileInput.click();
fileInput.onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      const res = await api('/import', { method: 'POST', body: JSON.stringify(data) });
      if (res) {
        alert(res.mensaje);
        cargarDatos();
      }
    } catch (err) {
      alert('Archivo JSON inválido.');
    }
  };
  reader.readAsText(file);
};

// ── Navegación SPA ─────────────────────────────────────────────────
document.querySelectorAll('.menu-item').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
    document.querySelectorAll('.menu-item').forEach(b => b.classList.remove('active'));
    document.getElementById(btn.getAttribute('data-target')).classList.remove('hidden');
    btn.classList.add('active');
    
    if (btn.getAttribute('data-target') === 'view-metricas') cargarMetricas();
    if (btn.getAttribute('data-target') === 'view-auditoria') cargarAuditoria();
  };
});

// ── SSE ────────────────────────────────────────────────────────────
const sse = new EventSource(`${BASE_URL}/sse`);
sse.addEventListener('flag-change', () => {
  cargarDatos();
  if (!document.getElementById('view-metricas').classList.contains('hidden')) cargarMetricas();
  if (!document.getElementById('view-auditoria').classList.contains('hidden')) cargarAuditoria();
});

// Inicializar
cargarDatos();
