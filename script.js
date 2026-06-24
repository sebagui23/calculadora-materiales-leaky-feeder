const MATERIALS = [
  {
    key: "cable",
    name: "Cable leaky feeder",
    unit: (r) => `rollo(s) de ${formatNumber(r.longitudRollo, 0)} m`,
    criterion: "Cantidad mínima de rollos para cubrir la longitud total de la red",
    quantity: (r) => r.rollosCable,
  },
  {
    key: "amplificador",
    name: "Amplificador de línea",
    unit: () => "unidad(es)",
    criterion: "Amplificadores ubicados aproximadamente cada separación indicada",
    quantity: (r) => r.cantidadAmplificadores,
  },
  {
    key: "sp2",
    name: "Splitter / derivador 1x2",
    unit: () => "unidad(es)",
    criterion: "Cantidad de bifurcaciones 1x2 ingresada por el usuario",
    quantity: (r) => r.cantidadSp2,
  },
  {
    key: "sp3",
    name: "Splitter / derivador 1x3",
    unit: () => "unidad(es)",
    criterion: "Cantidad de bifurcaciones 1x3 ingresada por el usuario",
    quantity: (r) => r.cantidadSp3,
  },
  {
    key: "empalme",
    name: "Caja de empalme",
    unit: () => "unidad(es)",
    criterion: "Solo se cuentan cuando un tramo entre componentes se arma uniendo pedazos de cable",
    quantity: (r) => r.cantidadCajasEmpalme,
  },
  {
    key: "fuente",
    name: "Fuente / inyector DC",
    unit: () => "unidad(es)",
    criterion: "Cantidad de amplificadores dividida entre el máximo de amplificadores por fuente",
    quantity: (r) => r.fuentesDc,
  },
  {
    key: "antena",
    name: "Antena final ANT",
    unit: () => "unidad(es)",
    criterion: "Cantidad de finales declarados como antena",
    quantity: (r) => r.cantidadAnt,
  },
  {
    key: "ter",
    name: "Terminación TER",
    unit: () => "unidad(es)",
    criterion: "Cantidad de finales declarados como terminación",
    quantity: (r) => r.cantidadTer,
  },
];

const DEFAULTS = {
  longitudTotal: 1000,
  longitudRollo: 500,
  cantidadSp2: 1,
  cantidadSp3: 0,
  cantidadAnt: 0,
  cantidadTer: 2,
  separacionAmp: 400,
  maxAmpFuente: 14,
};

let lastResults = null;
let lastBom = [];

function byId(id) {
  return document.getElementById(id);
}

function getNumber(id) {
  const value = Number(byId(id).value);
  return Number.isFinite(value) ? value : 0;
}

function getNonNegativeInteger(id) {
  return Math.max(0, Math.floor(getNumber(id)));
}

function formatNumber(value, decimals = 2) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "0";

  if (Math.abs(numeric - Math.round(numeric)) < 1e-9) {
    return numeric.toLocaleString("es-PE", {
      maximumFractionDigits: 0,
    });
  }

  return numeric.toLocaleString("es-PE", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function escapeCsv(value) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function calcularCantidadAmplificadores(longitudTotal, separacionAmp) {
  if (longitudTotal <= 0 || separacionAmp <= 0) return 0;
  return Math.max(0, Math.ceil(longitudTotal / separacionAmp) - 1);
}

function generarTramos(longitudTotal, separacionAmp) {
  const tramos = [];
  if (longitudTotal <= 0 || separacionAmp <= 0) return tramos;

  let restante = longitudTotal;
  let numeroTramo = 1;

  while (restante > 1e-9) {
    const longitudTramo = Math.min(separacionAmp, restante);

    tramos.push({
      numeroTramo,
      longitud: longitudTramo,
    });

    restante -= longitudTramo;
    numeroTramo += 1;
  }

  return tramos;
}

function seleccionarRolloParaTramoCompleto(rollos, longitudTramo) {
  let mejorIndice = null;
  let menorSobrante = Infinity;

  rollos.forEach((rollo, index) => {
    if (rollo.restante >= longitudTramo) {
      const sobrante = rollo.restante - longitudTramo;
      if (sobrante < menorSobrante) {
        menorSobrante = sobrante;
        mejorIndice = index;
      }
    }
  });

  return mejorIndice;
}

function seleccionarRolloConMayorSobrante(rollos) {
  let mejorIndice = null;
  let mayorSobrante = 0;

  rollos.forEach((rollo, index) => {
    if (rollo.restante > mayorSobrante) {
      mayorSobrante = rollo.restante;
      mejorIndice = index;
    }
  });

  return mejorIndice;
}

function calcularCajasEmpalme(longitudTotal, longitudRollo, separacionAmp) {
  if (longitudTotal <= 0 || longitudRollo <= 0 || separacionAmp <= 0) {
    return 0;
  }

  const rollosNecesarios = Math.ceil(longitudTotal / longitudRollo);
  const rollos = Array.from({ length: rollosNecesarios }, (_, index) => ({
    numero: index + 1,
    restante: longitudRollo,
  }));

  const tramos = generarTramos(longitudTotal, separacionAmp);
  let totalCajas = 0;

  tramos.forEach((tramo) => {
    const piezas = [];
    const indiceCompleto = seleccionarRolloParaTramoCompleto(
      rollos,
      tramo.longitud
    );

    if (indiceCompleto !== null) {
      rollos[indiceCompleto].restante -= tramo.longitud;
      piezas.push(tramo.longitud);
      return;
    }

    let restanteTramo = tramo.longitud;

    while (restanteTramo > 1e-9) {
      const indice = seleccionarRolloConMayorSobrante(rollos);
      if (indice === null) break;

      const longitudPieza = Math.min(rollos[indice].restante, restanteTramo);
      rollos[indice].restante -= longitudPieza;
      restanteTramo -= longitudPieza;
      piezas.push(longitudPieza);
    }

    totalCajas += Math.max(0, piezas.length - 1);
  });

  return totalCajas;
}

function leerEntradas() {
  return {
    longitudTotal: Math.max(1, getNumber("longitudTotal")),
    longitudRollo: Math.max(1, getNumber("longitudRollo")),
    cantidadSp2: getNonNegativeInteger("cantidadSp2"),
    cantidadSp3: getNonNegativeInteger("cantidadSp3"),
    cantidadAnt: getNonNegativeInteger("cantidadAnt"),
    cantidadTer: getNonNegativeInteger("cantidadTer"),
    separacionAmp: Math.max(1, getNumber("separacionAmp")),
    maxAmpFuente: Math.max(1, getNonNegativeInteger("maxAmpFuente")),
  };
}

function validarFinales(inputs) {
  const salidasFinales = 1 + inputs.cantidadSp2 + 2 * inputs.cantidadSp3;
  const finalesDeclarados = inputs.cantidadAnt + inputs.cantidadTer;
  const status = byId("estadoFinales");

  byId("ramasGeneradasPreview").textContent = salidasFinales;

  if (salidasFinales === finalesDeclarados) {
    status.className = "status-box success";
    status.textContent = "La cantidad de ANT + TER coincide con las ramas finales.";
    return true;
  }

  status.className = "status-box error";
  status.textContent =
    `ANT + TER = ${finalesDeclarados}, pero la red tiene ${salidasFinales} ` +
    "rama(s) final(es). Deben coincidir.";
  return false;
}

function calcularResultados(inputs) {
  const rollosCable = Math.ceil(inputs.longitudTotal / inputs.longitudRollo);
  const cableDisponible = rollosCable * inputs.longitudRollo;
  const cableSobrante = cableDisponible - inputs.longitudTotal;
  const cantidadAmplificadores = calcularCantidadAmplificadores(
    inputs.longitudTotal,
    inputs.separacionAmp
  );
  const fuentesDc =
    cantidadAmplificadores === 0
      ? 0
      : Math.ceil(cantidadAmplificadores / inputs.maxAmpFuente);
  const salidasFinales =
    1 + inputs.cantidadSp2 + 2 * inputs.cantidadSp3;
  const cantidadCajasEmpalme = calcularCajasEmpalme(
    inputs.longitudTotal,
    inputs.longitudRollo,
    inputs.separacionAmp
  );

  return {
    ...inputs,
    rollosCable,
    cableDisponible,
    cableSobrante,
    cantidadAmplificadores,
    fuentesDc,
    salidasFinales,
    cantidadCajasEmpalme,
  };
}

function mostrarResultados(resultados) {
  byId("mCableUsado").textContent = `${formatNumber(resultados.longitudTotal, 0)} m`;
  byId("mCableDisponible").textContent = `${formatNumber(resultados.cableDisponible, 0)} m`;
  byId("mCableSobrante").textContent = `${formatNumber(resultados.cableSobrante, 0)} m`;
  byId("mRollos").textContent = resultados.rollosCable;

  byId("mAmplificadores").textContent = resultados.cantidadAmplificadores;
  byId("mFuentes").textContent = resultados.fuentesDc;
  byId("mAntenas").textContent = resultados.cantidadAnt;
  byId("mTer").textContent = resultados.cantidadTer;

  byId("mSp2").textContent = resultados.cantidadSp2;
  byId("mSp3").textContent = resultados.cantidadSp3;
  byId("mEmpalmes").textContent = resultados.cantidadCajasEmpalme;
  byId("mRamas").textContent = resultados.salidasFinales;
}

function crearInputsPrecios() {
  const container = byId("priceInputs");
  container.innerHTML = "";

  MATERIALS.forEach((material) => {
    const label = document.createElement("label");
    label.className = "field";

    const span = document.createElement("span");
    span.textContent = `Precio unitario - ${material.name}`;

    const input = document.createElement("input");
    input.id = `price-${material.key}`;
    input.type = "number";
    input.min = "0";
    input.step = "1";
    input.value = "0";
    input.addEventListener("input", actualizarBom);

    label.append(span, input);
    container.appendChild(label);
  });
}

function obtenerPrecio(materialKey) {
  return Math.max(0, Number(byId(`price-${materialKey}`).value) || 0);
}

function construirBom(resultados) {
  return MATERIALS.map((material) => {
    const cantidad = Number(material.quantity(resultados));
    const precioUnitario = obtenerPrecio(material.key);

    return {
      material: material.name,
      cantidad,
      unidad: material.unit(resultados),
      criterio: material.criterion,
      precioUnitario,
      costoTotal: cantidad * precioUnitario,
    };
  });
}

function actualizarBom() {
  if (!lastResults) return;

  lastBom = construirBom(lastResults);
  const incluirCostos = lastBom.some((fila) => fila.precioUnitario > 0);
  const head = byId("bomHead");
  const body = byId("bomBody");

  head.innerHTML = `
    <tr>
      <th>Material</th>
      <th>Cantidad</th>
      <th>Unidad</th>
      <th>Criterio usado</th>
      ${incluirCostos ? "<th>Precio unitario</th><th>Costo total</th>" : ""}
    </tr>
  `;

  body.innerHTML = "";

  lastBom.forEach((fila) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${fila.material}</td>
      <td>${formatNumber(fila.cantidad, 0)}</td>
      <td>${fila.unidad}</td>
      <td>${fila.criterio}</td>
      ${
        incluirCostos
          ? `<td>${formatNumber(fila.precioUnitario, 2)}</td>
             <td>${formatNumber(fila.costoTotal, 2)}</td>`
          : ""
      }
    `;
    body.appendChild(row);
  });

  const costSummary = byId("costSummary");
  if (incluirCostos) {
    const total = lastBom.reduce((sum, fila) => sum + fila.costoTotal, 0);
    byId("costoTotal").textContent = formatNumber(total, 2);
    costSummary.classList.remove("hidden");
  } else {
    costSummary.classList.add("hidden");
  }
}

function actualizarCriterios(resultados) {
  const criterios = [
    "La longitud total ingresada se interpreta como la suma aproximada de troncal y ramas.",
    `La cantidad de amplificadores se estima con una separación de ${formatNumber(resultados.separacionAmp, 0)} m.`,
    "La estación base no se cuenta como amplificador de línea.",
    "Si queda un tramo final adicional después del último múltiplo de la separación recomendada, se mantiene un amplificador antes de ese tramo.",
    "Cada splitter 1x2 agrega una salida final adicional.",
    "Cada splitter 1x3 agrega dos salidas finales adicionales.",
    "La suma de finales ANT + TER debe coincidir con la cantidad de ramas finales generadas por los splitters.",
    `Las fuentes DC se estiman considerando máximo ${resultados.maxAmpFuente} amplificadores por fuente.`,
    "Las cajas de empalme solo se cuentan cuando un tramo entre dos componentes debe armarse con dos o más pedazos de cable.",
    "Si el cable termina en estación base, amplificador, splitter, TER o ANT, no se cuenta como caja de empalme.",
  ];

  const list = byId("criteriaList");
  list.innerHTML = criterios.map((criterio) => `<li>${criterio}</li>`).join("");
}

function calcular({ scroll = false } = {}) {
  const inputs = leerEntradas();
  if (!validarFinales(inputs)) {
    return false;
  }

  lastResults = calcularResultados(inputs);
  mostrarResultados(lastResults);
  actualizarBom();
  actualizarCriterios(lastResults);

  if (scroll) {
    byId("resultadosSection").scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  return true;
}

function descargarCsv() {
  if (!lastResults || !lastBom.length) {
    const ok = calcular();
    if (!ok) return;
  }

  const incluirCostos = lastBom.some((fila) => fila.precioUnitario > 0);
  const headers = [
    "Material",
    "Cantidad",
    "Unidad",
    "Criterio usado",
    ...(incluirCostos ? ["Precio unitario", "Costo total"] : []),
  ];

  const rows = lastBom.map((fila) => [
    fila.material,
    fila.cantidad,
    fila.unidad,
    fila.criterio,
    ...(incluirCostos ? [fila.precioUnitario, fila.costoTotal] : []),
  ]);

  const csv = [
    headers.map(escapeCsv).join(","),
    ...rows.map((row) => row.map(escapeCsv).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\ufeff", csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "lista_materiales_leaky_feeder.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function restablecer() {
  Object.entries(DEFAULTS).forEach(([id, value]) => {
    byId(id).value = value;
  });

  MATERIALS.forEach((material) => {
    byId(`price-${material.key}`).value = 0;
  });

  calcular();
}

function activarEventos() {
  [
    "longitudTotal",
    "longitudRollo",
    "cantidadSp2",
    "cantidadSp3",
    "cantidadAnt",
    "cantidadTer",
    "separacionAmp",
    "maxAmpFuente",
  ].forEach((id) => {
    byId(id).addEventListener("input", () => {
      validarFinales(leerEntradas());
    });
  });

  byId("calcularBtn").addEventListener("click", () => calcular({ scroll: true }));
  byId("restablecerBtn").addEventListener("click", restablecer);
  byId("descargarCsvBtn").addEventListener("click", descargarCsv);
}

crearInputsPrecios();
activarEventos();
calcular();
