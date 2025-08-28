import { db } from "./firebase-init.js";
import {
  collection,
  getDocs,
  query,
  where,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// -------------------------
// Referências de elementos
// -------------------------
const tipoBoloSelect = document.getElementById("tipo-bolo-select");

const personalizadoSection = document.getElementById("personalizado-section");
const vulcaoSection = document.getElementById("vulcao-section");

const tamanhoSelect = document.getElementById("tamanho-select");
const massaSelect = document.getElementById("massa-select");

// NOVOS (recheios múltiplos)
const qtdRecheioSelect = document.getElementById("qtd-recheio-select");
const recheiosContainer = document.getElementById("recheios-container");

// Vulcão
const massaVulcaoSelect = document.getElementById("massa-vulcao-select");
const tamanhoVulcaoSelect = document.getElementById("tamanho-vulcao-select");
const saborVulcaoSelect = document.getElementById("sabor-vulcao-select");

// Resumo / total / modal
const resumoList = document.getElementById("resumo-list");
const totalPrecoSpan = document.getElementById("total-preco");
const btnFinalizar = document.getElementById("btn-finalizar");

const modal = document.getElementById("modal-confirm");
const modalItensList = document.getElementById("modal-itens-list");
const modalTotal = document.getElementById("modal-total");
const modalClose = document.getElementById("modal-close");
const confirmarPedidoBtn = document.getElementById("confirmar-pedido");

// -------------------------
// Estado
// -------------------------
let selecionados = {
  tipoBolo: null,
  tamanho: null,
  massa: null,
  recheios: [],      // << array de recheios
  doces: null,
  outros: null,
  massaVulcao: null,
  tamanhoVulcao: null,
  saborVulcao: null,
};

let precos = {
  tamanho: 0,
  massa: 0,
  recheios: [],      // << array de preços dos recheios
  doces: 0,
  outros: 0,
  massaVulcao: 0,
  tamanhoVulcao: 0,
  saborVulcao: 0,
};

// -------------------------
// Helpers
// -------------------------
function getRecheioSelects() {
  return [...document.querySelectorAll(".recheio-select")];
}

function limparSelecionados() {
  // Personalizado
  selecionados.tamanho = null;
  selecionados.massa = null;
  selecionados.recheios = [];
  selecionados.doces = null;
  selecionados.outros = null;

  // Vulcão
  selecionados.massaVulcao = null;
  selecionados.tamanhoVulcao = null;
  selecionados.saborVulcao = null;

  // Preços
  precos.tamanho = 0;
  precos.massa = 0;
  precos.recheios = [];
  precos.doces = 0;
  precos.outros = 0;
  precos.massaVulcao = 0;
  precos.tamanhoVulcao = 0;
  precos.saborVulcao = 0;

  // Limpa campos
  tamanhoSelect.value = "";
  massaSelect.value = "";
  qtdRecheioSelect.value = "";
  recheiosContainer.innerHTML = "";

  massaVulcaoSelect.value = "";
  tamanhoVulcaoSelect.innerHTML = `<option value="">Selecione o tamanho</option>`;
  tamanhoVulcaoSelect.disabled = true;
  saborVulcaoSelect.value = "";
}

// Preenche um <select> com dados do Firestore
async function preencherSelect(selectEl, collectionName, filtroTipo = null) {
  selectEl.innerHTML = `<option value="">Selecione</option>`;
  const col = collection(db, collectionName);

  let qy;
  if (Array.isArray(filtroTipo)) {
    qy = query(col, where("tipo", "in", filtroTipo));
  } else if (typeof filtroTipo === "string" && filtroTipo) {
    qy = query(col, where("tipo", "==", filtroTipo));
  } else {
    qy = query(col);
  }

  const snapshot = await getDocs(qy);
  let items = [];
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    items.push({ id: docSnap.id, data });
  });

  // Ordena tamanhos por fatias
  if (collectionName === "tamanhos") {
    items.sort((a, b) => (a.data.fatias || 0) - (b.data.fatias || 0));
  }

  items.forEach(({ id, data }) => {
    const nome = data.fatias || data.nome || "Sem nome";
    const valor = data.valor || 0;
    const option = document.createElement("option");
    option.value = id;
    const nomeExibicao = collectionName === "tamanhos" ? `${nome} fatias` : nome;
    option.textContent = `${nomeExibicao} - R$ ${parseFloat(valor).toFixed(2)}`;
    option.dataset.nome = nomeExibicao;
    option.dataset.valor = valor;
    selectEl.appendChild(option);
  });
}

// -------------------------
// Carregamento inicial
// -------------------------
async function carregarOpcoes() {
  await preencherSelect(tamanhoSelect, "tamanhos");
  await preencherSelect(massaSelect, "massas", ["tradicionais", "especiais"]);
  // NÃO carregamos recheios aqui; eles serão carregados nos selects dinâmicos
  await carregarSaboresVulcao();
  carregarMassasVulcao();
}

// -------------------------
// Handlers Comuns
// -------------------------
function handleSelectChange(field, selectEl) {
  const selectedOption = selectEl.selectedOptions[0];
  if (!selectedOption || !selectedOption.value) {
    selecionados[field] = null;
    precos[field] = 0;
  } else {
    selecionados[field] = {
      id: selectedOption.value,
      nome: selectedOption.dataset.nome,
      valor: parseFloat(selectedOption.dataset.valor),
    };
    precos[field] = selecionados[field].valor;
  }
  atualizarResumo();
}

// -------------------------
// Recheios múltiplos
// -------------------------
async function gerarSelectsRecheios(qtd) {
  recheiosContainer.innerHTML = "";
  selecionados.recheios = [];
  precos.recheios = [];

  for (let i = 0; i < qtd; i++) {
    const label = document.createElement("label");
    label.textContent = `Recheio ${i + 1}:`;
    label.className = "label";

    const select = document.createElement("select");
    select.className = "select recheio-select";

    await preencherSelect(select, "recheios", ["tradicionais", "especiais"]);

    select.addEventListener("change", () => {
      const selectedOption = select.selectedOptions[0];

      if (!selectedOption || !selectedOption.value) {
        selecionados.recheios[i] = null;
        precos.recheios[i] = 0;
      } else {
        selecionados.recheios[i] = {
          id: selectedOption.value,
          nome: selectedOption.dataset.nome,
          valor: parseFloat(selectedOption.dataset.valor),
        };
        precos.recheios[i] = selecionados.recheios[i].valor;
      }

      // Bloqueia opções já escolhidas em outros selects
      updateRecheioOptions();
      atualizarResumo();
    });

    recheiosContainer.appendChild(label);
    recheiosContainer.appendChild(select);
  }

  // Atualiza bloqueios iniciais (caso já haja alguma seleção)
  updateRecheioOptions();
}

/**
 * Bloqueia (desabilita) nos selects de recheio as opções que já foram escolhidas
 * em outros selects, evitando repetições.
 */
function updateRecheioOptions() {
  const selects = getRecheioSelects();
  const valoresSelecionados = selects.map((s) => s.value).filter(Boolean);

  selects.forEach((select, idx) => {
    const escolhidosOutros = new Set(
      valoresSelecionados.filter((_, i) => i !== idx)
    );

    [...select.options].forEach((opt) => {
      if (!opt.value) return; // ignora "Selecione"
      // desabilita se a opção já foi escolhida em outro select
      opt.disabled = escolhidosOutros.has(opt.value);
    });

    // Se a opção atual ficou desabilitada porque outro select escolheu a mesma,
    // limpa este select para o usuário escolher outra.
    const atual = select.value;
    if (atual && [...select.options].some(o => o.value === atual && o.disabled)) {
      select.value = "";
      selecionados.recheios[idx] = null;
      precos.recheios[idx] = 0;
    }
  });
}

// Listener da quantidade de recheios
qtdRecheioSelect.addEventListener("change", () => {
  const qtd = parseInt(qtdRecheioSelect.value);
  if (isNaN(qtd) || qtd <= 0) {
    recheiosContainer.innerHTML = "";
    selecionados.recheios = [];
    precos.recheios = [];
    atualizarResumo();
    return;
  }
  gerarSelectsRecheios(qtd);
});

// -------------------------
// Bolo Vulcão
// -------------------------
function carregarMassasVulcao() {
  const tipos = ["Simples", "Premium", "Grif"];
  massaVulcaoSelect.innerHTML = `<option value="">Selecione a massa</option>`;
  tipos.forEach((tipo) => {
    const option = document.createElement("option");
    option.value = tipo;
    option.textContent = tipo;
    massaVulcaoSelect.appendChild(option);
  });
  tamanhoVulcaoSelect.innerHTML = `<option value="">Selecione o tamanho</option>`;
  tamanhoVulcaoSelect.disabled = true;
}

async function carregarTamanhosVulcao(tipo) {
  tamanhoVulcaoSelect.innerHTML = `<option value="">Selecione o tamanho</option>`;
  if (!tipo) {
    tamanhoVulcaoSelect.disabled = true;
    return;
  }
  tamanhoVulcaoSelect.disabled = false;

  const col = collection(db, "tamanhovulcao");
  const qy = query(col, where("tipo", "==", tipo.toLowerCase()));
  const snapshot = await getDocs(qy);

  let items = [];
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    items.push({ id: docSnap.id, data });
  });

  items.sort((a, b) => (a.data.valor || 0) - (b.data.valor || 0));

  items.forEach(({ id, data }) => {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = `${data.nome} - R$ ${parseFloat(data.valor).toFixed(2)}`;
    option.dataset.nome = data.nome;
    option.dataset.valor = data.valor;
    tamanhoVulcaoSelect.appendChild(option);
  });
}

async function carregarSaboresVulcao() {
  saborVulcaoSelect.innerHTML = `<option value="">Selecione o sabor</option>`;
  const col = collection(db, "sabores_bolo_vulcao");
  const snapshot = await getDocs(col);
  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const option = document.createElement("option");
    option.value = docSnap.id;
    option.textContent = `${data.nome} - R$ ${parseFloat(data.valor).toFixed(2)}`;
    option.dataset.nome = data.nome;
    option.dataset.valor = data.valor;
    saborVulcaoSelect.appendChild(option);
  });
}

// Listeners Vulcão
massaVulcaoSelect.addEventListener("change", async () => {
  const tipo = massaVulcaoSelect.value;
  selecionados.massaVulcao = null;
  precos.massaVulcao = 0;
  tamanhoVulcaoSelect.value = "";
  saborVulcaoSelect.value = "";
  await carregarTamanhosVulcao(tipo);
  atualizarResumo();
});

tamanhoVulcaoSelect.addEventListener("change", () =>
  handleSelectChange("tamanhoVulcao", tamanhoVulcaoSelect)
);
saborVulcaoSelect.addEventListener("change", () =>
  handleSelectChange("saborVulcao", saborVulcaoSelect)
);

// Listeners Personalizado (tamanho/massa)
tamanhoSelect.addEventListener("change", () => handleSelectChange("tamanho", tamanhoSelect));
massaSelect.addEventListener("change", () => handleSelectChange("massa", massaSelect));

// -------------------------
// Resumo & Total
// -------------------------
function atualizarResumo() {
  resumoList.innerHTML = "";
  let total = 0;

  if (selecionados.tipoBolo === "personalizado") {
    // tamanho e massa
    ["tamanho", "massa"].forEach((key) => {
      if (selecionados[key]) {
        const li = document.createElement("li");
        li.textContent = `${selecionados[key].nome} - R$ ${selecionados[key].valor.toFixed(2)}`;
        resumoList.appendChild(li);
        total += precos[key];
      }
    });

    // recheios múltiplos
    selecionados.recheios.forEach((r, i) => {
      if (r) {
        const li = document.createElement("li");
        li.textContent = `Recheio ${i + 1}: ${r.nome} - R$ ${r.valor.toFixed(2)}`;
        resumoList.appendChild(li);
        total += r.valor;
      }
    });
  } else if (selecionados.tipoBolo === "vulcao") {
    ["massaVulcao", "tamanhoVulcao", "saborVulcao"].forEach((key) => {
      if (selecionados[key]) {
        const li = document.createElement("li");
        li.textContent = `${selecionados[key].nome} - R$ ${selecionados[key].valor.toFixed(2)}`;
        resumoList.appendChild(li);
        total += precos[key];
      }
    });
  }

  totalPrecoSpan.textContent = total.toFixed(2);
}

// -------------------------
// Modal
// -------------------------
btnFinalizar.addEventListener("click", () => {
  if (selecionados.tipoBolo === "personalizado") {
    const temRecheio = selecionados.recheios.some((r) => !!r);
    if (!selecionados.tamanho || !selecionados.massa || !temRecheio) {
      alert("Por favor, selecione tamanho, massa e pelo menos 1 recheio para o bolo personalizado.");
      return;
    }
  } else if (selecionados.tipoBolo === "vulcao") {
    if (!selecionados.massaVulcao || !selecionados.tamanhoVulcao || !selecionados.saborVulcao) {
      alert("Por favor, selecione massa, tamanho e sabor para o bolo vulcão.");
      return;
    }
  } else {
    alert("Selecione o tipo de bolo.");
    return;
  }

  // Preencher lista da modal
  modalItensList.innerHTML = "";
  let total = 0;

  if (selecionados.tipoBolo === "personalizado") {
    ["tamanho", "massa"].forEach((key) => {
      if (selecionados[key]) {
        const li = document.createElement("li");
        li.textContent = `${selecionados[key].nome} - R$ ${selecionados[key].valor.toFixed(2)}`;
        modalItensList.appendChild(li);
        total += precos[key];
      }
    });

    selecionados.recheios.forEach((r, i) => {
      if (r) {
        const li = document.createElement("li");
        li.textContent = `Recheio ${i + 1}: ${r.nome} - R$ ${r.valor.toFixed(2)}`;
        modalItensList.appendChild(li);
        total += r.valor;
      }
    });
  } else if (selecionados.tipoBolo === "vulcao") {
    ["massaVulcao", "tamanhoVulcao", "saborVulcao"].forEach((key) => {
      if (selecionados[key]) {
        const li = document.createElement("li");
        li.textContent = `${selecionados[key].nome} - R$ ${selecionados[key].valor.toFixed(2)}`;
        modalItensList.appendChild(li);
        total += precos[key];
      }
    });
  }

  modalTotal.textContent = total.toFixed(2);
  modal.style.display = "flex";
});

// Fechar modal
modalClose.addEventListener("click", () => {
  modal.style.display = "none";
});
window.addEventListener("click", (e) => {
  if (e.target === modal) modal.style.display = "none";
});

// -------------------------
// WhatsApp
// -------------------------
confirmarPedidoBtn.addEventListener("click", () => {
  let mensagem = "Olá! Gostaria de fazer um pedido:\n\n";

  if (selecionados.tipoBolo === "personalizado") {
    mensagem += "Tipo de bolo: Personalizado\n";
    if (selecionados.tamanho) mensagem += `- ${selecionados.tamanho.nome} - R$ ${selecionados.tamanho.valor.toFixed(2)}\n`;
    if (selecionados.massa) mensagem += `- ${selecionados.massa.nome} - R$ ${selecionados.massa.valor.toFixed(2)}\n`;

    selecionados.recheios.forEach((r, i) => {
      if (r) mensagem += `- Recheio ${i + 1}: ${r.nome} - R$ ${r.valor.toFixed(2)}\n`;
    });
  } else if (selecionados.tipoBolo === "vulcao") {
    mensagem += "Tipo de bolo: Bolo Vulcão\n";
    ["massaVulcao", "tamanhoVulcao", "saborVulcao"].forEach((key) => {
      if (selecionados[key]) {
        mensagem += `- ${selecionados[key].nome} - R$ ${selecionados[key].valor.toFixed(2)}\n`;
      }
    });
  }

  mensagem += `\nTotal: R$ ${modalTotal.textContent}`;

  const numeroWhatsApp = "5584996255836";
  const url = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensagem)}`;
  window.open(url, "_blank");
});

// -------------------------
// Tipo de bolo
// -------------------------
tipoBoloSelect.addEventListener("change", () => {
  selecionados.tipoBolo = tipoBoloSelect.value;

  if (selecionados.tipoBolo === "personalizado") {
    personalizadoSection.style.display = "block";
    vulcaoSection.style.display = "none";
  } else if (selecionados.tipoBolo === "vulcao") {
    personalizadoSection.style.display = "none";
    vulcaoSection.style.display = "block";
  } else {
    personalizadoSection.style.display = "none";
    vulcaoSection.style.display = "none";
  }

  limparSelecionados();
  atualizarResumo();
});

// -------------------------
// Inicialização
// -------------------------
carregarOpcoes();
