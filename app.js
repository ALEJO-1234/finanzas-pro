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
    configuracion: {
        porcentajeFondo: 50,
        porcentajeInversion: 50,
        ahorroAutomatico: 10
    },
    fondos: {
        emergencia: 0,
        liquidez: 0
    },
    inversiones: {
        bitcoin: { capital: 0, valorActual: 0 },
        ethereum: { capital: 0, valorActual: 0 },
        sp500: { capital: 0, valorActual: 0 },
        oro: { capital: 0, valorActual: 0 }
    },
    metas: [],
    historialPatrimonio: []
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
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'notifOut 0.3s ease-out forwards';
        setTimeout(() => notification.remove(), 300);
    }, 2500);
}

// ===== CÁLCULOS FINANCIEROS =====
function calcularTotalIngresos() {
    return appData.ingresos.sueldo + appData.ingresos.extras;
}

function calcularTotalGastos() {
    return appData.gastos.fijos + appData.gastos.variables;
}

function calcularBalanceMensual() {
    return calcularTotalIngresos() - calcularTotalGastos();
}

function calcularAhorroMensual() {
    const balance = calcularBalanceMensual();
    if (balance > 0) {
        return balance * (appData.configuracion.ahorroAutomatico / 100);
    }
    return 0;
}

function calcularObjetivoFondoEmergencia() {
    return calcularTotalGastos() * 3; // 3 meses de gastos
}

function calcularTotalInvertido() {
    let total = 0;
    for (let inv in appData.inversiones) {
        total += appData.inversiones[inv].capital;
    }
    return total;
}

function calcularValorActualInversiones() {
    let total = 0;
    for (let inv in appData.inversiones) {
        total += appData.inversiones[inv].valorActual;
    }
    return total;
}

function calcularPatrimonioTotal() {
    return appData.fondos.emergencia +
           appData.fondos.liquidez +
           calcularValorActualInversiones();
}

function calcularRentabilidadTotal() {
    const invertido = calcularTotalInvertido();
    const actual = calcularValorActualInversiones();
    if (invertido === 0) return 0;
    return ((actual - invertido) / invertido) * 100;
}

function calcularPorcentajeProfit(capital, valorActual) {
    if (capital === 0) return 0;
    return ((valorActual - capital) / capital) * 100;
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
    document.getElementById('patrimonioTotal').textContent = formatCurrency(patrimonioTotal);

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
    const ahorro = calcularAhorroMensual();

    document.getElementById('totalIngresosMes').textContent = formatCurrency(totalIngresos);
    document.getElementById('totalGastosMes').textContent = formatCurrency(totalGastos);

    const balanceEl = document.getElementById('balanceMensual');
    balanceEl.textContent = formatCurrency(balance);
    balanceEl.className = `stat-value ${balance >= 0 ? '' : 'expense'}`;

    document.getElementById('ahorroMensual').textContent = formatCurrency(ahorro);

    // Fondos
    const fondoEmergencia = appData.fondos.emergencia;
    const objetivoFondo = calcularObjetivoFondoEmergencia();

    document.getElementById('fondoEmergencia').textContent = formatCurrency(fondoEmergencia);
    document.getElementById('objetivoFondo').textContent = formatCurrency(objetivoFondo);
    document.getElementById('liquidez').textContent = formatCurrency(appData.fondos.liquidez);

    // Progreso fondo emergencia
    const progresoFondo = objetivoFondo > 0 ? (fondoEmergencia / objetivoFondo) * 100 : 0;
    document.getElementById('progresoFondo').style.width = `${Math.min(progresoFondo, 100)}%`;
    document.getElementById('porcentajeFondoEmergencia').textContent = `${Math.min(progresoFondo, 100).toFixed(0)}%`;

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

    document.getElementById('porcentajeFondo').value = appData.configuracion.porcentajeFondo;
    document.getElementById('porcentajeInversion').value = appData.configuracion.porcentajeInversion;

    document.getElementById('inputFondoEmergencia').value = appData.fondos.emergencia || '';
    document.getElementById('inputLiquidez').value = appData.fondos.liquidez || '';
}

function updateInversiones() {
    const inversiones = ['bitcoin', 'ethereum', 'sp500', 'oro'];
    const prefijos = ['btc', 'eth', 'sp500', 'oro'];

    inversiones.forEach((inv, index) => {
        const prefijo = prefijos[index];
        const data = appData.inversiones[inv];

        document.getElementById(`${prefijo}Capital`).value = data.capital || '';
        document.getElementById(`${prefijo}Valor`).value = data.valorActual || '';

        const profit = calcularPorcentajeProfit(data.capital, data.valorActual);
        const profitEl = document.getElementById(`${prefijo}Profit`);
        profitEl.textContent = formatPercent(profit);
        profitEl.className = `investment-profit-display ${profit >= 0 ? '' : 'negative'}`;
    });

    document.getElementById('totalInvertido').textContent = formatCurrency(calcularTotalInvertido());
    document.getElementById('valorActualInversiones').textContent = formatCurrency(calcularValorActualInversiones());

    const rentabilidad = calcularRentabilidadTotal();
    const rentEl = document.getElementById('rentabilidadTotal');
    rentEl.textContent = formatPercent(rentabilidad);
    rentEl.className = `summary-value ${rentabilidad >= 0 ? 'profit' : 'expense'}`;
}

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
                    <button class="goal-delete" onclick="eliminarMeta(${index})" title="Eliminar meta">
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

function updateAll() {
    updateResumen();
    updateIngresos();
    updateGastos();
    updateInversiones();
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
    const inversiones = calcularValorActualInversiones();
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
        { label: 'Fondo Emergencia', value: fondoEmergencia, color: '#F59E0B' },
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
    document.getElementById('saveIngresos').addEventListener('click', () => {
        appData.ingresos.sueldo = parseFloat(document.getElementById('sueldoMensual').value) || 0;
        appData.ingresos.extras = parseFloat(document.getElementById('ingresosExtra').value) || 0;
        saveData();
        updateAll();
    });

    // Gastos
    document.getElementById('saveGastos').addEventListener('click', () => {
        appData.gastos.fijos = parseFloat(document.getElementById('gastosFijos').value) || 0;
        appData.gastos.variables = parseFloat(document.getElementById('gastosVariables').value) || 0;
        appData.configuracion.porcentajeFondo = parseFloat(document.getElementById('porcentajeFondo').value) || 50;
        appData.configuracion.porcentajeInversion = parseFloat(document.getElementById('porcentajeInversion').value) || 50;
        saveData();
        updateAll();
    });

    // Fondos
    document.getElementById('guardarFondos').addEventListener('click', () => {
        appData.fondos.emergencia = parseFloat(document.getElementById('inputFondoEmergencia').value) || 0;
        appData.fondos.liquidez = parseFloat(document.getElementById('inputLiquidez').value) || 0;
        saveData();
        updateAll();
    });

    // Inversiones
    document.getElementById('saveInversiones').addEventListener('click', () => {
        const inversiones = [
            { nombre: 'bitcoin', prefijo: 'btc' },
            { nombre: 'ethereum', prefijo: 'eth' },
            { nombre: 'sp500', prefijo: 'sp500' },
            { nombre: 'oro', prefijo: 'oro' }
        ];

        inversiones.forEach(inv => {
            appData.inversiones[inv.nombre].capital = parseFloat(document.getElementById(`${inv.prefijo}Capital`).value) || 0;
            appData.inversiones[inv.nombre].valorActual = parseFloat(document.getElementById(`${inv.prefijo}Valor`).value) || 0;
        });

        saveData();
        updateAll();
    });

    // Auto-calcular totales
    setupAutoCalculations();
}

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

    // Inversiones
    const invInputs = ['btcCapital', 'btcValor', 'ethCapital', 'ethValor', 'sp500Capital', 'sp500Valor', 'oroCapital', 'oroValor'];
    invInputs.forEach(id => {
        document.getElementById(id).addEventListener('input', () => {
            const prefijos = ['btc', 'eth', 'sp500', 'oro'];
            let totalInvertido = 0;
            let valorActual = 0;

            prefijos.forEach(prefijo => {
                const capital = parseFloat(document.getElementById(`${prefijo}Capital`).value) || 0;
                const valor = parseFloat(document.getElementById(`${prefijo}Valor`).value) || 0;
                totalInvertido += capital;
                valorActual += valor;

                const profit = calcularPorcentajeProfit(capital, valor);
                const profitEl = document.getElementById(`${prefijo}Profit`);
                profitEl.textContent = formatPercent(profit);
                profitEl.className = `investment-profit-display ${profit >= 0 ? '' : 'negative'}`;
            });

            document.getElementById('totalInvertido').textContent = formatCurrency(totalInvertido);
            document.getElementById('valorActualInversiones').textContent = formatCurrency(valorActual);

            const rentabilidad = totalInvertido > 0 ? ((valorActual - totalInvertido) / totalInvertido) * 100 : 0;
            const rentEl = document.getElementById('rentabilidadTotal');
            rentEl.textContent = formatPercent(rentabilidad);
            rentEl.className = `summary-value ${rentabilidad >= 0 ? 'profit' : 'expense'}`;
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
            showNotification('Ingresa un nombre para la meta', 'error');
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
        showNotification('Meta creada exitosamente', 'success');
    });
}

// Funciones globales para metas
window.eliminarMeta = function(index) {
    if (confirm('¿Estás seguro de eliminar esta meta?')) {
        appData.metas.splice(index, 1);
        saveData();
        updateMetas();
        showNotification('Meta eliminada', 'success');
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
        showNotification('¡Felicidades! Has alcanzado tu meta 🎉', 'success');
    } else {
        showNotification(`+${formatCurrency(monto)} agregado`, 'success');
    }
};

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
    console.log('Iniciando Finanzas Pro v2.0...');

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

    console.log('App lista');
});
