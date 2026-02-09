// ===== CONFIGURACIÓN INICIAL =====
const APP_DATA_KEY = 'finanzasPersonalesV2';

// ===== ESTRUCTURA DE DATOS =====
let appData = {
    ingresos: {
        sueldo: 0,
        extras: 0
    },
    gastos: {
        fijos: 0,
        variables: 0
    },
    configuracion: {},
    fondos: {
        emergencia: 0,
        liquidez: 0
    },
    inversiones: [],
    bitcoin: {
        compras: []
    },
    metas: [],
    historialPatrimonio: [],
    gastosDetalle: [],
    categoriasPersonalizadas: []
};

// ===== FUNCIONES DE ALMACENAMIENTO =====
function loadData() {
    const stored = localStorage.getItem(APP_DATA_KEY);
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            appData = { ...appData, ...parsed };
            // Asegurar que existan las nuevas propiedades
            if (!appData.metas) appData.metas = [];
            if (!appData.historialPatrimonio) appData.historialPatrimonio = [];
            if (!appData.gastosDetalle) appData.gastosDetalle = [];
            if (!appData.categoriasPersonalizadas) appData.categoriasPersonalizadas = [];
            if (!appData.bitcoin) appData.bitcoin = { compras: [] };
            if (!appData.bitcoin.compras) appData.bitcoin.compras = [];
            // Migrar inversiones del formato antiguo al nuevo
            if (appData.inversiones && !Array.isArray(appData.inversiones)) {
                appData.inversiones = [];
            }
            console.log('Datos cargados correctamente');
        } catch (e) {
            console.error('Error al cargar datos:', e);
        }
    }
}

function saveData() {
    try {
        // Actualizar historial de patrimonio
        actualizarHistorialPatrimonio();
        localStorage.setItem(APP_DATA_KEY, JSON.stringify(appData));
        console.log('Datos guardados');
        showNotification('Guardado correctamente', 'success');
    } catch (e) {
        console.error('Error al guardar:', e);
        showNotification('Error al guardar', 'error');
    }
}

function actualizarHistorialPatrimonio() {
    const hoy = new Date();
    const mesActual = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
    const patrimonioActual = calcularPatrimonioTotal();

    // Buscar si ya existe registro del mes actual
    const indexMes = appData.historialPatrimonio.findIndex(h => h.mes === mesActual);

    if (indexMes >= 0) {
        appData.historialPatrimonio[indexMes].valor = patrimonioActual;
    } else {
        appData.historialPatrimonio.push({
            mes: mesActual,
            valor: patrimonioActual,
            fecha: hoy.toISOString()
        });
    }

    // Mantener solo los últimos 12 meses
    if (appData.historialPatrimonio.length > 12) {
        appData.historialPatrimonio = appData.historialPatrimonio.slice(-12);
    }
}

// ===== NOTIFICACIONES =====
function showNotification(message, type = 'success') {
    document.querySelectorAll('.notification').forEach(n => n.remove());

    const notification = document.createElement('div');
    notification.className = `notification ${type}`;

    const icon = type === 'success'
        ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 6L9 17l-5-5"/></svg>'
        : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>';

    notification.innerHTML = `${icon}<span>${message}</span>`;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'notifOut 0.3s ease-out forwards';
        setTimeout(() => notification.remove(), 300);
    }, 2500);
}

// ===== ANIMACIÓN DE VALORES =====
function animateValue(element, newValue, isCurrency = true) {
    const prevValue = parseFloat(element.dataset.animValue) || 0;
    element.dataset.animValue = newValue;

    if (Math.abs(prevValue - newValue) < 0.01) {
        element.textContent = isCurrency ? formatCurrency(newValue) : `${newValue.toFixed(0)}%`;
        return;
    }

    const duration = 500;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = prevValue + (newValue - prevValue) * eased;
        element.textContent = isCurrency ? formatCurrency(current) : `${current.toFixed(0)}%`;
        if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
}

// ===== BUTTON LOADING =====
function withLoading(btn, callback) {
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<span class="btn-spinner"></span> Guardando...';
    btn.disabled = true;
    btn.classList.add('btn-loading');

    setTimeout(() => {
        callback();
        btn.innerHTML = originalHTML;
        btn.disabled = false;
        btn.classList.remove('btn-loading');
    }, 400);
}

// ===== CÁLCULOS FINANCIEROS =====
function calcularTotalIngresos() {
    return appData.ingresos.sueldo + appData.ingresos.extras;
}

function calcularTotalGastos() {
    const fijos = appData.gastos.fijos + appData.gastos.variables;
    const detalle = calcularTotalGastosDetalle();
    return fijos + detalle;
}

function calcularTotalGastosDetalle() {
    const mesActual = getMesActual();
    return appData.gastosDetalle
        .filter(g => g.mes === mesActual)
        .reduce((sum, g) => sum + g.monto, 0);
}

function getMesActual() {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
}

function getCategoriasMap() {
    const categorias = {
        'alquiler': { emoji: '🏠', nombre: 'Alquiler' },
        'servicios': { emoji: '💡', nombre: 'Servicios' },
        'gasolina': { emoji: '⛽', nombre: 'Gasolina' },
        'alimentacion': { emoji: '🛒', nombre: 'Alimentación' },
        'transporte': { emoji: '🚌', nombre: 'Transporte' },
        'ocio': { emoji: '🎮', nombre: 'Ocio' },
        'ropa': { emoji: '👕', nombre: 'Ropa' },
        'salud': { emoji: '💊', nombre: 'Salud' },
        'educacion': { emoji: '📚', nombre: 'Educación' },
        'suscripciones': { emoji: '📱', nombre: 'Suscripciones' },
        'otros': { emoji: '📦', nombre: 'Otros' }
    };
    // Agregar categorías personalizadas
    appData.categoriasPersonalizadas.forEach(cat => {
        categorias[cat.id] = { emoji: '🏷️', nombre: cat.nombre };
    });
    return categorias;
}

function calcularBalanceMensual() {
    return calcularTotalIngresos() - calcularTotalGastos();
}

function calcularTotalInversiones() {
    return appData.inversiones.reduce((sum, inv) => sum + inv.monto, 0);
}

function calcularPatrimonioTotal() {
    return appData.fondos.emergencia +
           appData.fondos.liquidez +
           calcularTotalInversiones();
}

// ===== FORMATEO =====
function formatCurrency(amount) {
    return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 2
    }).format(amount);
}

function formatCurrencyShort(amount) {
    if (amount >= 1000000) {
        return new Intl.NumberFormat('es-ES', {
            style: 'currency',
            currency: 'EUR',
            maximumFractionDigits: 1
        }).format(amount / 1000000) + 'M';
    }
    if (amount >= 1000) {
        return new Intl.NumberFormat('es-ES', {
            style: 'currency',
            currency: 'EUR',
            maximumFractionDigits: 1
        }).format(amount / 1000) + 'K';
    }
    return formatCurrency(amount);
}

function formatPercent(value) {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
}

// ===== ACTUALIZAR UI =====
function updateResumen() {
    // Patrimonio total
    const patrimonioTotal = calcularPatrimonioTotal();
    animateValue(document.getElementById('patrimonioTotal'), patrimonioTotal);

    // Calcular cambio mensual
    const historial = appData.historialPatrimonio;
    if (historial.length >= 2) {
        const anterior = historial[historial.length - 2].valor;
        const cambio = anterior > 0 ? ((patrimonioTotal - anterior) / anterior) * 100 : 0;
        const changeEl = document.getElementById('patrimonioChange');
        changeEl.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="${cambio >= 0 ? 'M18 15l-6-6-6 6' : 'M6 9l6 6 6-6'}"/>
            </svg>
            <span>${formatPercent(cambio)} este mes</span>
        `;
        changeEl.className = `hero-change ${cambio >= 0 ? 'positive' : 'negative'}`;
    }

    // Stats
    const totalIngresos = calcularTotalIngresos();
    const totalGastos = calcularTotalGastos();
    const balance = calcularBalanceMensual();

    animateValue(document.getElementById('totalIngresosMes'), totalIngresos);
    animateValue(document.getElementById('totalGastosMes'), totalGastos);

    const balanceEl = document.getElementById('balanceMensual');
    animateValue(balanceEl, balance);
    balanceEl.className = `stat-value ${balance >= 0 ? '' : 'expense'}`;

    // Fondos
    animateValue(document.getElementById('fondoEmergencia'), appData.fondos.emergencia);
    animateValue(document.getElementById('liquidez'), appData.fondos.liquidez);

    // Actualizar gráficos
    updateGrowthChart();
    updateDonutChart();
}

function updateIngresos() {
    document.getElementById('sueldoMensual').value = appData.ingresos.sueldo || '';
    document.getElementById('ingresosExtra').value = appData.ingresos.extras || '';
    document.getElementById('totalIngresos').textContent = formatCurrency(calcularTotalIngresos());
}

function updateGastos() {
    document.getElementById('gastosFijos').value = appData.gastos.fijos || '';
    document.getElementById('gastosVariables').value = appData.gastos.variables || '';
    document.getElementById('totalGastos').textContent = formatCurrency(calcularTotalGastos());

    document.getElementById('inputFondoEmergencia').value = appData.fondos.emergencia || '';
    document.getElementById('inputLiquidez').value = appData.fondos.liquidez || '';

    // Set default date to today
    const fechaInput = document.getElementById('gastoFecha');
    if (fechaInput && !fechaInput.value) {
        fechaInput.value = new Date().toISOString().split('T')[0];
    }

    // Load custom categories into select
    loadCustomCategories();

    // Update detail views
    updateResumenCategorias();
    updateListaGastos();
}

function loadCustomCategories() {
    const select = document.getElementById('gastoCategoria');
    select.querySelectorAll('option[data-custom]').forEach(opt => opt.remove());

    appData.categoriasPersonalizadas.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.textContent = '\u{1F3F7}\uFE0F ' + cat.nombre;
        option.dataset.custom = 'true';
        select.appendChild(option);
    });
}

function updateResumenCategorias() {
    const container = document.getElementById('resumenCategorias');
    const mesActual = getMesActual();
    const gastosMes = appData.gastosDetalle.filter(g => g.mes === mesActual);

    if (gastosMes.length === 0) {
        container.innerHTML = '<div class="empty-state small"><p>No hay gastos registrados este mes</p></div>';
        return;
    }

    const categorias = getCategoriasMap();
    const porCategoria = {};

    gastosMes.forEach(g => {
        if (!porCategoria[g.categoria]) {
            porCategoria[g.categoria] = { total: 0, count: 0 };
        }
        porCategoria[g.categoria].total += g.monto;
        porCategoria[g.categoria].count++;
    });

    const totalMes = gastosMes.reduce((sum, g) => sum + g.monto, 0);

    container.innerHTML = Object.entries(porCategoria)
        .sort((a, b) => b[1].total - a[1].total)
        .map(([cat, data]) => {
            const info = categorias[cat] || { emoji: '\u{1F4E6}', nombre: cat };
            const porcentaje = totalMes > 0 ? (data.total / totalMes * 100) : 0;
            return `
                <div class="category-item">
                    <div class="category-left">
                        <span class="category-emoji">${info.emoji}</span>
                        <div>
                            <span class="category-name">${info.nombre}</span>
                            <span class="category-count">${data.count} gasto${data.count > 1 ? 's' : ''}</span>
                        </div>
                    </div>
                    <span class="category-amount">-${formatCurrency(data.total)}</span>
                </div>
                <div class="category-bar">
                    <div class="category-bar-fill" style="width: ${porcentaje}%"></div>
                </div>
            `;
        }).join('');
}

function updateListaGastos() {
    const container = document.getElementById('listaGastos');
    const filtro = document.getElementById('filtroMesGastos').value;
    const categorias = getCategoriasMap();

    let gastos = appData.gastosDetalle.map((g, index) => ({ ...g, _index: index }));

    if (filtro === 'actual') {
        const mesActual = getMesActual();
        gastos = gastos.filter(g => g.mes === mesActual);
    }

    gastos.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    if (gastos.length === 0) {
        container.innerHTML = '<div class="empty-state small"><p>Sin gastos registrados</p></div>';
        return;
    }

    container.innerHTML = gastos.map(g => {
        const info = categorias[g.categoria] || { emoji: '\u{1F4E6}', nombre: g.categoria };
        const fecha = new Date(g.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
        return `
            <div class="gasto-item">
                <div class="gasto-left">
                    <span class="gasto-emoji">${info.emoji}</span>
                    <div class="gasto-info">
                        <span class="gasto-desc">${g.descripcion || info.nombre}</span>
                        <span class="gasto-meta">${info.nombre} \u00B7 ${fecha}</span>
                    </div>
                </div>
                <div class="gasto-right">
                    <span class="gasto-amount">-${formatCurrency(g.monto)}</span>
                    <button class="gasto-delete" onclick="eliminarGasto(${g._index})" title="Eliminar">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 6L6 18M6 6l12 12"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function updateInversiones() {
    animateValue(document.getElementById('totalInvertido'), calcularTotalInversiones());

    const container = document.getElementById('listaInversiones');
    const empty = document.getElementById('emptyInversiones');

    if (appData.inversiones.length === 0) {
        container.innerHTML = '';
        if (empty) container.appendChild(empty);
        if (empty) empty.style.display = 'block';
        return;
    }

    container.innerHTML = appData.inversiones.map((inv, index) => `
        <div class="inv-card">
            <div class="inv-card-left">
                <div class="inv-card-symbol">${inv.simbolo}</div>
                <span class="inv-card-name">${inv.nombre}</span>
            </div>
            <div class="inv-card-right">
                <span class="inv-card-monto">${inv.simbolo}${inv.monto.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                <button class="inv-card-delete" onclick="eliminarInversion(${index})" title="Eliminar">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M18 6L6 18M6 6l12 12"/>
                    </svg>
                </button>
            </div>
        </div>
    `).join('');
}

window.eliminarInversion = function(index) {
    if (confirm('\u00BFEliminar esta inversi\u00F3n?')) {
        appData.inversiones.splice(index, 1);
        saveData();
        updateInversiones();
        updateResumen();
    }
};

function updateMetas() {
    const container = document.getElementById('listaMetasContainer');
    const emptyState = document.getElementById('emptyMetas');

    if (appData.metas.length === 0) {
        container.innerHTML = '';
        container.appendChild(emptyState);
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';
    container.innerHTML = appData.metas.map((meta, index) => {
        const progreso = meta.objetivo > 0 ? (meta.actual / meta.objetivo) * 100 : 0;
        return `
            <div class="goal-card" data-index="${index}">
                <div class="goal-header">
                    <div class="goal-info">
                        <span class="goal-icon">${meta.icono}</span>
                        <span class="goal-name">${meta.nombre}</span>
                    </div>
                    <button class="goal-delete" onclick="eliminarMeta(${index})" title="Eliminar objetivo">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                    </button>
                </div>
                <div class="goal-amounts">
                    <div class="goal-current">
                        <span>Ahorrado</span>
                        <strong>${formatCurrency(meta.actual)}</strong>
                    </div>
                    <div class="goal-target">
                        <span>Objetivo</span>
                        <strong>${formatCurrency(meta.objetivo)}</strong>
                    </div>
                </div>
                <div class="goal-progress">
                    <div class="goal-progress-bar">
                        <div class="goal-progress-fill" style="width: ${Math.min(progreso, 100)}%"></div>
                    </div>
                </div>
                <div class="goal-percent">${progreso.toFixed(1)}% completado</div>
                <div class="goal-edit">
                    <input type="number" class="input-field" id="editMeta${index}" placeholder="Agregar monto" min="0" step="0.01">
                    <button onclick="agregarAMeta(${index})">Agregar</button>
                </div>
            </div>
        `;
    }).join('');
}

function updateBitcoin() {
    const compras = appData.bitcoin.compras;

    const totalBTC = compras.reduce((sum, c) => sum + c.cantidadBTC, 0);
    const totalUSD = compras.reduce((sum, c) => sum + c.montoUSD, 0);
    const precioPromedio = totalBTC > 0 ? totalUSD / totalBTC : 0;

    document.getElementById('totalBTC').textContent = totalBTC.toFixed(8);
    document.getElementById('totalBTCusd').textContent = '$' + totalUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    document.getElementById('precioPromedioBTC').textContent = '$' + precioPromedio.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Set default date
    const fechaInput = document.getElementById('btcFecha');
    if (fechaInput && !fechaInput.value) {
        fechaInput.value = new Date().toISOString().split('T')[0];
    }

    // Render list
    const container = document.getElementById('listaBTCcompras');

    if (compras.length === 0) {
        container.innerHTML = '<div class="empty-state small"><p>Sin compras registradas</p></div>';
        return;
    }

    const sorted = compras.map((c, i) => ({ ...c, _index: i })).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));

    container.innerHTML = sorted.map(c => {
        const fecha = new Date(c.fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
        const precioUnit = c.cantidadBTC > 0 ? (c.montoUSD / c.cantidadBTC) : 0;
        return `
            <div class="btc-compra-item">
                <div class="btc-compra-left">
                    <span class="btc-compra-icon">\u20BF</span>
                    <div class="btc-compra-info">
                        <span class="btc-compra-cantidad">${c.cantidadBTC.toFixed(8)} BTC</span>
                        <span class="btc-compra-meta">${fecha}</span>
                    </div>
                </div>
                <div class="btc-compra-right">
                    <div>
                        <span class="btc-compra-usd">$${c.montoUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        <span class="btc-compra-precio">@ $${precioUnit.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <button class="btc-compra-delete" onclick="eliminarBTCcompra(${c._index})" title="Eliminar">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M18 6L6 18M6 6l12 12"/>
                        </svg>
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

window.eliminarBTCcompra = function(index) {
    if (confirm('\u00BFEliminar esta compra?')) {
        appData.bitcoin.compras.splice(index, 1);
        saveData();
        updateBitcoin();
    }
};

function updateAll() {
    updateResumen();
    updateIngresos();
    updateGastos();
    updateInversiones();
    updateBitcoin();
    updateMetas();
}

// ===== GRÁFICO DE CRECIMIENTO =====
function updateGrowthChart() {
    const canvas = document.getElementById('growthChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const container = canvas.parentElement;
    const width = container.clientWidth - 32;
    const height = 220;

    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    // Obtener datos
    let historial = appData.historialPatrimonio;

    // Si no hay historial, crear datos de ejemplo
    if (historial.length < 2) {
        const patrimonioActual = calcularPatrimonioTotal();
        historial = [];
        const hoy = new Date();
        for (let i = 5; i >= 0; i--) {
            const fecha = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
            const variacion = 1 - (i * 0.05) + (Math.random() * 0.1 - 0.05);
            historial.push({
                mes: `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`,
                valor: patrimonioActual * Math.max(variacion, 0.5)
            });
        }
    }

    // Configuración
    const padding = { top: 30, right: 20, bottom: 40, left: 60 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Limpiar
    ctx.clearRect(0, 0, width, height);

    if (historial.length === 0) {
        ctx.fillStyle = '#9CA3AF';
        ctx.font = '14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Sin datos de historial', width / 2, height / 2);
        return;
    }

    // Calcular rangos
    const valores = historial.map(h => h.valor);
    const maxVal = Math.max(...valores) * 1.1 || 100;
    const minVal = Math.min(...valores) * 0.9 || 0;
    const rangeVal = maxVal - minVal || 1;

    // Dibujar líneas de fondo
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
        const y = padding.top + (chartHeight / 4) * i;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();

        // Valores en eje Y
        const valor = maxVal - (rangeVal / 4) * i;
        ctx.fillStyle = '#9CA3AF';
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(formatCurrencyShort(valor), padding.left - 8, y + 4);
    }

    // Calcular puntos
    const puntos = historial.map((h, i) => ({
        x: padding.left + (chartWidth / (historial.length - 1 || 1)) * i,
        y: padding.top + chartHeight - ((h.valor - minVal) / rangeVal) * chartHeight,
        valor: h.valor,
        mes: h.mes
    }));

    // Dibujar área bajo la línea
    const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    gradient.addColorStop(0, 'rgba(245, 158, 11, 0.3)');
    gradient.addColorStop(1, 'rgba(245, 158, 11, 0)');

    ctx.beginPath();
    ctx.moveTo(puntos[0].x, height - padding.bottom);
    puntos.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(puntos[puntos.length - 1].x, height - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Dibujar línea
    ctx.beginPath();
    ctx.moveTo(puntos[0].x, puntos[0].y);

    // Curva suave
    for (let i = 1; i < puntos.length; i++) {
        const xc = (puntos[i].x + puntos[i - 1].x) / 2;
        const yc = (puntos[i].y + puntos[i - 1].y) / 2;
        ctx.quadraticCurveTo(puntos[i - 1].x, puntos[i - 1].y, xc, yc);
    }
    ctx.lineTo(puntos[puntos.length - 1].x, puntos[puntos.length - 1].y);

    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Dibujar puntos
    puntos.forEach((p, i) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#0A0E1A';
        ctx.fill();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Etiquetas de mes
        const nombreMes = new Date(p.mes + '-01').toLocaleDateString('es-ES', { month: 'short' });
        ctx.fillStyle = '#9CA3AF';
        ctx.font = '11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1), p.x, height - padding.bottom + 20);
    });
}

// ===== GRÁFICO CIRCULAR (DONUT) =====
function updateDonutChart() {
    const canvas = document.getElementById('patrimonioChart');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const size = 280;

    canvas.width = size * window.devicePixelRatio;
    canvas.height = size * window.devicePixelRatio;
    canvas.style.width = size + 'px';
    canvas.style.height = size + 'px';
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2 - 20;
    const innerRadius = radius * 0.65;

    // Datos
    const fondoEmergencia = appData.fondos.emergencia;
    const liquidez = appData.fondos.liquidez;
    const inversiones = calcularTotalInversiones();
    const total = fondoEmergencia + liquidez + inversiones;

    // Actualizar centro
    document.getElementById('chartCenterValue').textContent = formatCurrencyShort(total);

    // Limpiar
    ctx.clearRect(0, 0, size, size);

    if (total === 0) {
        // Dibujar círculo vacío
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
        ctx.arc(centerX, centerY, innerRadius, 0, Math.PI * 2, true);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.fill();

        // Actualizar leyenda
        updateChartLegend([
            { label: 'Sin datos', value: 0, color: '#374151' }
        ]);
        return;
    }

    // Datos para el gráfico
    const data = [
        { label: 'Fondo Liquidez', value: fondoEmergencia, color: '#F59E0B' },
        { label: 'Liquidez', value: liquidez, color: '#10B981' },
        { label: 'Inversiones', value: inversiones, color: '#6366F1' }
    ].filter(item => item.value > 0);

    // Dibujar sectores
    let startAngle = -Math.PI / 2;

    data.forEach((item, index) => {
        const sliceAngle = (item.value / total) * Math.PI * 2;
        const endAngle = startAngle + sliceAngle;

        // Dibujar sector
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.arc(centerX, centerY, innerRadius, endAngle, startAngle, true);
        ctx.closePath();

        ctx.fillStyle = item.color;
        ctx.fill();

        // Pequeño espacio entre sectores
        if (data.length > 1) {
            ctx.strokeStyle = '#0A0E1A';
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        startAngle = endAngle;
    });

    // Actualizar leyenda
    updateChartLegend(data);
}

function updateChartLegend(data) {
    const legend = document.getElementById('chartLegend');
    if (!legend) return;

    legend.innerHTML = data.map(item => `
        <div class="legend-item">
            <span class="legend-color" style="background: ${item.color}"></span>
            <span>${item.label}: ${formatCurrency(item.value)}</span>
        </div>
    `).join('');
}

// ===== NAVEGACIÓN ENTRE TABS =====
function setupTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.dataset.tab;

            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));

            button.classList.add('active');
            document.getElementById(targetTab).classList.add('active');

            // Actualizar gráficos al cambiar a resumen
            if (targetTab === 'resumen') {
                setTimeout(() => {
                    updateGrowthChart();
                    updateDonutChart();
                }, 100);
            }
        });
    });
}

// ===== MANEJO DE FORMULARIOS =====
function setupFormHandlers() {
    // Ingresos
    document.getElementById('saveIngresos').addEventListener('click', function() {
        withLoading(this, () => {
            appData.ingresos.sueldo = parseFloat(document.getElementById('sueldoMensual').value) || 0;
            appData.ingresos.extras = parseFloat(document.getElementById('ingresosExtra').value) || 0;
            saveData();
            updateAll();
        });
    });

    // Gastos fijos
    document.getElementById('saveGastos').addEventListener('click', function() {
        withLoading(this, () => {
            appData.gastos.fijos = parseFloat(document.getElementById('gastosFijos').value) || 0;
            appData.gastos.variables = parseFloat(document.getElementById('gastosVariables').value) || 0;
            saveData();
            updateAll();
        });
    });

    // Fondos
    document.getElementById('guardarFondos').addEventListener('click', function() {
        withLoading(this, () => {
            appData.fondos.emergencia = parseFloat(document.getElementById('inputFondoEmergencia').value) || 0;
            appData.fondos.liquidez = parseFloat(document.getElementById('inputLiquidez').value) || 0;
            saveData();
            updateAll();
        });
    });

    // Toggle formulario nueva inversión
    document.getElementById('btnNuevaInversion').addEventListener('click', () => {
        const form = document.getElementById('formNuevaInversion');
        form.classList.toggle('hidden');
    });

    // Agregar inversión
    document.getElementById('addInversion').addEventListener('click', function() {
        const simbolo = document.getElementById('invSimbolo').value.trim();
        const nombre = document.getElementById('invNombre').value.trim();
        const monto = parseFloat(document.getElementById('invMonto').value) || 0;

        if (!simbolo) {
            showNotification('Ingresa un símbolo ($, €, R$...)', 'error');
            return;
        }
        if (!nombre) {
            showNotification('Ingresa un nombre', 'error');
            return;
        }
        if (monto <= 0) {
            showNotification('Ingresa un monto válido', 'error');
            return;
        }

        appData.inversiones.push({ simbolo, nombre, monto });

        document.getElementById('invSimbolo').value = '';
        document.getElementById('invNombre').value = '';
        document.getElementById('invMonto').value = '';
        document.getElementById('formNuevaInversion').classList.add('hidden');

        saveData();
        updateInversiones();
        updateResumen();
        showNotification('Inversión agregada', 'success');
    });

    // Agregar gasto detallado
    document.getElementById('addGasto').addEventListener('click', function() {
        const categoria = document.getElementById('gastoCategoria').value;
        const descripcion = document.getElementById('gastoDescripcion').value.trim();
        const monto = parseFloat(document.getElementById('gastoMonto').value) || 0;
        const fechaInput = document.getElementById('gastoFecha');
        const fecha = fechaInput.value || new Date().toISOString().split('T')[0];

        if (monto <= 0) {
            showNotification('Ingresa un monto válido', 'error');
            return;
        }

        const fechaObj = new Date(fecha);
        const mes = `${fechaObj.getFullYear()}-${String(fechaObj.getMonth() + 1).padStart(2, '0')}`;
        const categoriasMap = getCategoriasMap();

        appData.gastosDetalle.push({
            categoria,
            descripcion: descripcion || (categoriasMap[categoria] ? categoriasMap[categoria].nombre : categoria),
            monto,
            fecha,
            mes
        });

        // Limpiar formulario
        document.getElementById('gastoDescripcion').value = '';
        document.getElementById('gastoMonto').value = '';
        fechaInput.value = new Date().toISOString().split('T')[0];

        saveData();
        updateAll();
        showNotification('Gasto registrado', 'success');
    });

    // Agregar categoría personalizada
    document.getElementById('btnAgregarCategoria').addEventListener('click', () => {
        const input = document.getElementById('nuevaCategoriaInput');
        const nombre = input.value.trim();

        if (!nombre) {
            showNotification('Ingresa un nombre para la categoría', 'error');
            return;
        }

        const id = nombre.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_áéíóúñ]/g, '');

        if (appData.categoriasPersonalizadas.some(c => c.id === id)) {
            showNotification('Esta categoría ya existe', 'error');
            return;
        }

        appData.categoriasPersonalizadas.push({ id, nombre });

        const select = document.getElementById('gastoCategoria');
        const option = document.createElement('option');
        option.value = id;
        option.textContent = '\u{1F3F7}\uFE0F ' + nombre;
        option.dataset.custom = 'true';
        select.appendChild(option);
        select.value = id;

        input.value = '';
        saveData();
        showNotification('Categoría "' + nombre + '" creada', 'success');
    });

    // Filtro de gastos por mes
    document.getElementById('filtroMesGastos').addEventListener('change', () => {
        updateListaGastos();
    });

    // Registrar compra Bitcoin
    document.getElementById('addBTCcompra').addEventListener('click', function() {
        const fecha = document.getElementById('btcFecha').value || new Date().toISOString().split('T')[0];
        const cantidadBTC = parseFloat(document.getElementById('btcCantidad').value) || 0;
        const montoUSD = parseFloat(document.getElementById('btcMontoUSD').value) || 0;

        if (cantidadBTC <= 0) {
            showNotification('Ingresa la cantidad de BTC', 'error');
            return;
        }
        if (montoUSD <= 0) {
            showNotification('Ingresa el monto en USD', 'error');
            return;
        }

        appData.bitcoin.compras.push({ fecha, cantidadBTC, montoUSD });

        // Limpiar formulario
        document.getElementById('btcCantidad').value = '';
        document.getElementById('btcMontoUSD').value = '';
        document.getElementById('btcFecha').value = new Date().toISOString().split('T')[0];

        saveData();
        updateBitcoin();
        showNotification('Compra de BTC registrada', 'success');
    });

    // Auto-calcular totales
    setupAutoCalculations();
}

// Eliminar gasto individual
window.eliminarGasto = function(index) {
    appData.gastosDetalle.splice(index, 1);
    saveData();
    updateAll();
    showNotification('Gasto eliminado', 'success');
};

function setupAutoCalculations() {
    // Ingresos
    ['sueldoMensual', 'ingresosExtra'].forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
            const sueldo = parseFloat(document.getElementById('sueldoMensual').value) || 0;
            const extras = parseFloat(document.getElementById('ingresosExtra').value) || 0;
            document.getElementById('totalIngresos').textContent = formatCurrency(sueldo + extras);
        });
    });

    // Gastos
    ['gastosFijos', 'gastosVariables'].forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
            const fijos = parseFloat(document.getElementById('gastosFijos').value) || 0;
            const variables = parseFloat(document.getElementById('gastosVariables').value) || 0;
            document.getElementById('totalGastos').textContent = formatCurrency(fijos + variables);
        });
    });

}

// ===== METAS FINANCIERAS =====
function setupMetas() {
    const modalMeta = document.getElementById('modalMeta');
    const btnNuevaMeta = document.getElementById('btnNuevaMeta');
    const btnPrimeraMeta = document.getElementById('btnPrimeraMeta');
    const closeModalMeta = document.getElementById('closeModalMeta');
    const guardarMeta = document.getElementById('guardarMeta');
    const iconSelector = document.getElementById('iconSelector');

    let selectedIcon = '🎯';

    // Abrir modal
    const abrirModal = () => {
        modalMeta.classList.remove('hidden');
        document.getElementById('metaNombre').value = '';
        document.getElementById('metaObjetivo').value = '';
        document.getElementById('metaActual').value = '';
        selectedIcon = '🎯';
        iconSelector.querySelectorAll('.icon-option').forEach(btn => {
            btn.classList.toggle('selected', btn.dataset.icon === selectedIcon);
        });
    };

    btnNuevaMeta.addEventListener('click', abrirModal);
    if (btnPrimeraMeta) {
        btnPrimeraMeta.addEventListener('click', abrirModal);
    }

    // Cerrar modal
    closeModalMeta.addEventListener('click', () => {
        modalMeta.classList.add('hidden');
    });

    modalMeta.querySelector('.modal-overlay').addEventListener('click', () => {
        modalMeta.classList.add('hidden');
    });

    // Seleccionar icono
    iconSelector.addEventListener('click', (e) => {
        const btn = e.target.closest('.icon-option');
        if (btn) {
            selectedIcon = btn.dataset.icon;
            iconSelector.querySelectorAll('.icon-option').forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        }
    });

    // Guardar meta
    guardarMeta.addEventListener('click', () => {
        const nombre = document.getElementById('metaNombre').value.trim();
        const objetivo = parseFloat(document.getElementById('metaObjetivo').value) || 0;
        const actual = parseFloat(document.getElementById('metaActual').value) || 0;

        if (!nombre) {
            showNotification('Ingresa un nombre para el objetivo', 'error');
            return;
        }

        if (objetivo <= 0) {
            showNotification('El objetivo debe ser mayor a 0', 'error');
            return;
        }

        appData.metas.push({
            nombre,
            objetivo,
            actual,
            icono: selectedIcon,
            fechaCreacion: new Date().toISOString()
        });

        saveData();
        updateMetas();
        modalMeta.classList.add('hidden');
        showNotification('Objetivo creado exitosamente', 'success');
    });
}

// Funciones globales para metas
window.eliminarMeta = function(index) {
    if (confirm('¿Estás seguro de eliminar este objetivo?')) {
        appData.metas.splice(index, 1);
        saveData();
        updateMetas();
        showNotification('Objetivo eliminado', 'success');
    }
};

window.agregarAMeta = function(index) {
    const input = document.getElementById(`editMeta${index}`);
    const monto = parseFloat(input.value) || 0;

    if (monto <= 0) {
        showNotification('Ingresa un monto válido', 'error');
        return;
    }

    appData.metas[index].actual += monto;
    input.value = '';
    saveData();
    updateMetas();

    if (appData.metas[index].actual >= appData.metas[index].objetivo) {
        showNotification('¡Felicidades! Has alcanzado tu objetivo 🎉', 'success');
    } else {
        showNotification(`+${formatCurrency(monto)} agregado`, 'success');
    }
};

// ===== EXPORTAR / IMPORTAR =====
function exportData() {
    const data = JSON.stringify(appData, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'finanzas-pro-backup-' + new Date().toISOString().split('T')[0] + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotification('Backup exportado correctamente', 'success');
}

function importData() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target.result);
                if (!imported.ingresos && !imported.gastos && !imported.fondos) {
                    showNotification('Archivo no válido', 'error');
                    return;
                }
                appData = { ...appData, ...imported };
                localStorage.setItem(APP_DATA_KEY, JSON.stringify(appData));
                updateAll();
                showNotification('Datos importados correctamente', 'success');
            } catch (err) {
                showNotification('Error al leer el archivo', 'error');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

// ===== SETTINGS DROPDOWN =====
function setupSettings() {
    const btnSettings = document.getElementById('btnSettings');
    const dropdown = document.getElementById('settingsDropdown');
    const btnExportar = document.getElementById('btnExportar');
    const btnImportar = document.getElementById('btnImportar');

    btnSettings.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('hidden');
    });

    document.addEventListener('click', () => {
        dropdown.classList.add('hidden');
    });

    dropdown.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    btnExportar.addEventListener('click', () => {
        dropdown.classList.add('hidden');
        exportData();
    });

    btnImportar.addEventListener('click', () => {
        dropdown.classList.add('hidden');
        importData();
    });
}

// ===== PWA - INSTALACIÓN =====
let deferredPrompt;
const installPrompt = document.getElementById('installPrompt');
const installBtn = document.getElementById('installBtn');
const dismissBtn = document.getElementById('dismissBtn');

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installPrompt) {
        installPrompt.classList.remove('hidden');
    }
});

if (installBtn) {
    installBtn.addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        console.log(`Instalación: ${outcome}`);
        deferredPrompt = null;
        installPrompt.classList.add('hidden');
    });
}

if (dismissBtn) {
    dismissBtn.addEventListener('click', () => {
        installPrompt.classList.add('hidden');
    });
}

window.addEventListener('appinstalled', () => {
    console.log('PWA instalada');
    if (installPrompt) {
        installPrompt.classList.add('hidden');
    }
    showNotification('¡App instalada correctamente!', 'success');
});

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', () => {
    console.log('Iniciando Finanzas Pro v3.0...');

    // Registrar Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('service-worker.js')
            .then(reg => console.log('Service Worker registrado'))
            .catch(err => console.error('Error SW:', err));
    }

    // Cargar datos
    loadData();

    // Configurar UI
    setupTabs();
    setupFormHandlers();
    setupMetas();
    setupSettings();

    // Actualizar todo
    updateAll();

    // Actualizar gráficos en resize
    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
            if (document.getElementById('resumen').classList.contains('active')) {
                updateGrowthChart();
                updateDonutChart();
            }
        }, 250);
    });

    // Splash screen fade out
    setTimeout(() => {
        const splash = document.getElementById('splashScreen');
        if (splash) {
            splash.classList.add('fade-out');
            setTimeout(() => splash.remove(), 600);
        }
    }, 800);

    console.log('App lista');
});
