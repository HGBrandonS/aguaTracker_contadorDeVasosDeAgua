// =========================================
// 1. ESTADO INICIAL Y LOCALSTORAGE
// =========================================
const CLAVE_STORAGE = "aguatracker_datos";
const DIAS_NOMBRES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

const datosPorDefecto = {
    meta: { tipo: "diaria", valor: 8 },
    registros: {} // Ejemplo: { "2026-12-23": 5 }
};

function cargarDatos() {
    const guardado = localStorage.getItem(CLAVE_STORAGE);
    if (!guardado) return structuredClone(datosPorDefecto);
    return JSON.parse(guardado);
}

function guardarDatos() {
    localStorage.setItem(CLAVE_STORAGE, JSON.stringify(datos));
}

let datos = cargarDatos();

// =========================================
// 2. FECHAS (Lunes a Domingo en YYYY-MM-DD)
// =========================================
function formatearFecha(fecha) {
    const y = fecha.getFullYear();
    const m = String(fecha.getMonth() + 1).padStart(2, "0");
    const d = String(fecha.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function obtenerHoy() {
    return formatearFecha(new Date());
}

function obtenerFechasSemanaActual() {
    const hoy = new Date();
    // En JS: Domingo = 0, Lunes = 1 ... Sábado = 6
    // Lo convertimos para que Lunes = 0 y Domingo = 6
    const diaSemana = hoy.getDay() === 0 ? 6 : hoy.getDay() - 1;

    const lunes = new Date(hoy);
    lunes.setDate(hoy.getDate() - diaSemana);

    const fechas = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(lunes);
        d.setDate(lunes.getDate() + i);
        fechas.push(formatearFecha(d));
    }
    return fechas;
}

// =========================================
// 3. REFERENCIAS AL DOM
// =========================================
const elContador = document.getElementById("contador-hoy");
const elBarraProgreso = document.querySelector("#progressbar > div");
const btnMas = document.querySelector(".vaso-mas");
const btnMenos = document.querySelector(".vaso-menos");
const btnEditarMeta = document.querySelector(".boton_encabezado");
const itemsMeta = document.querySelectorAll(".selector-meta li");

const elBarras = document.querySelectorAll(".barra");
const elLineaMeta = document.querySelector(".linea-meta");
const elTextoMeta = document.querySelector(".linea-meta span");

const elTotal = document.getElementById("stat-total");
const elPromedio = document.getElementById("stat-promedio");
const elMax = document.getElementById("stat-max");
const elMin = document.getElementById("stat-min");

// =========================================
// 4. RENDER: CALCULAR Y PINTAR TODO
// =========================================
function render() {
    const hoy = obtenerHoy();
    const vasosHoy = datos.registros[hoy] || 0;
    const fechasSemana = obtenerFechasSemanaActual();
    const valoresSemana = fechasSemana.map((f) => datos.registros[f] || 0);

    // Calcular total y promedio semanal
    const totalSemana = valoresSemana.reduce((acc, n) => acc + n, 0);
    const promedioSemana = totalSemana / 7;

    // Meta diaria equivalente (para comparar en el gráfico y barra)
    const metaDiaria =
        datos.meta.tipo === "diaria"
            ? datos.meta.valor
            : Math.ceil(datos.meta.valor / 7);

    // Actualizar tarjeta izquierda según el tipo de meta
    if (datos.meta.tipo === "diaria") {
        elContador.textContent = `${vasosHoy} / ${datos.meta.valor} vasos hoy`;
        const pct = Math.min((vasosHoy / datos.meta.valor) * 100, 100);
        elBarraProgreso.style.width = `${pct}%`;
    } else {
        elContador.textContent = `${totalSemana} / ${datos.meta.valor} vasos esta semana`;
        const pct = Math.min((totalSemana / datos.meta.valor) * 100, 100);
        elBarraProgreso.style.width = `${pct}%`;
    }

    // Marcar visualmente qué selector de meta está activo
    itemsMeta.forEach((li) => {
        const esActivo = li.textContent.trim().toLowerCase() === datos.meta.tipo;
        li.style.backgroundColor = esActivo ? "#19A6E8" : "transparent";
        li.style.color = esActivo ? "#FFFFFF" : "rgba(0, 0, 0, 0.6)";
    });

    // Encontrar máximo y mínimo de la semana
    const maxValor = Math.max(...valoresSemana);
    const minValor = Math.min(...valoresSemana);
    const idxMax = valoresSemana.indexOf(maxValor);
    const idxMin = valoresSemana.indexOf(minValor);

    // Escala del gráfico para que ninguna barra se salga de la tarjeta
    const techoEscala = Math.max(metaDiaria, maxValor, 1);

    // Pintar las 7 barras
    elBarras.forEach((barra, i) => {
        const valor = valoresSemana[i];
        const alturaPct = (valor / techoEscala) * 100;
        barra.style.height = `${alturaPct}%`;

        barra.classList.remove("max", "min");
        if (totalSemana > 0) {
            if (i === idxMax) barra.classList.add("max");
            else if (i === idxMin) barra.classList.add("min");
        }
    });

    // Actualizar texto y posición aproximada de la línea de meta
    elTextoMeta.textContent = `Meta (${metaDiaria})`;
    const posLinea = 14 + (metaDiaria / techoEscala) * 72;
    elLineaMeta.style.bottom = `${Math.min(posLinea, 88)}%`;

    // Actualizar las 4 estadísticas
    elTotal.textContent = `${totalSemana} vasos`;
    elPromedio.textContent = `${promedioSemana.toFixed(1)} / día`;

    if (totalSemana > 0) {
        elMax.textContent = `${DIAS_NOMBRES[idxMax]} (${maxValor})`;
        elMin.textContent = `${DIAS_NOMBRES[idxMin]} (${minValor})`;
    } else {
        elMax.textContent = "—";
        elMin.textContent = "—";
    }
}

// =========================================
// 5. EVENTOS (CLICS DEL USUARIO)
// =========================================
btnMas.addEventListener("click", () => {
    const hoy = obtenerHoy();
    datos.registros[hoy] = (datos.registros[hoy] || 0) + 1;
    guardarDatos();
    render();
});

btnMenos.addEventListener("click", () => {
    const hoy = obtenerHoy();
    const actual = datos.registros[hoy] || 0;
    if (actual > 0) {
        datos.registros[hoy] = actual - 1;
        guardarDatos();
        render();
    }
});

itemsMeta.forEach((li) => {
    li.addEventListener("click", () => {
        const nuevoTipo = li.textContent.trim().toLowerCase(); // "diaria" o "semanal"
        if (nuevoTipo === datos.meta.tipo) return;

        datos.meta.tipo = nuevoTipo;
        // Convertir automáticamente el valor para que tenga sentido
        datos.meta.valor =
            nuevoTipo === "semanal"
                ? datos.meta.valor * 7
                : Math.max(1, Math.round(datos.meta.valor / 7));

        guardarDatos();
        render();
    });
});

btnEditarMeta.addEventListener("click", () => {
    const entrada = prompt(
        `Nueva meta ${datos.meta.tipo} (número de vasos):`,
        datos.meta.valor
    );
    if (entrada === null) return; // Canceló

    const numero = parseInt(entrada, 10);
    if (isNaN(numero) || numero < 1) {
        alert("Ingresa un número válido mayor a 0.");
        return;
    }

    datos.meta.valor = numero;
    guardarDatos();
    render();
});

// Primera carga al abrir la página
render();