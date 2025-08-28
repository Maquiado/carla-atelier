import { db } from "./firebase-init.js";
import {
  collection,
  getDocs,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Referências dos selects e containers
const finalizarBtn = document.getElementById("btn-finalizar");
const docesSelect = document.getElementById("doces-select");
const outrosSelect = document.getElementById("outros-select");
const docesQtd = document.getElementById("doces-qtd");
const outrosQtd = document.getElementById("outros-qtd");
const adicionarDocesBtn = document.getElementById("btn-add-doce");
const adicionarOutrosBtn = document.getElementById("btn-add-outro");
const itensContainer = document.getElementById("resumo-list");
const totalPrecoSpan = document.getElementById("total-preco");

// Lista de itens selecionados
let itensSelecionados = [];

// Função para carregar doces
async function carregarDoces() {
  const querySnapshot = await getDocs(collection(db, "doces"));
  docesSelect.innerHTML = '<option value="">Selecione um doce</option>';
  querySnapshot.forEach((doc) => {
    const doce = doc.data();
    const option = document.createElement("option");
    option.value = doc.id;
    option.textContent = `${doce.nome} - R$ ${doce.valor}`;
    option.dataset.preco = doce.valor;
    option.dataset.nome = doce.nome;
    option.dataset.min = doce.minQuantity || 1;
    option.dataset.step = doce.stepQuantity || 1;
    docesSelect.appendChild(option);
  });
}

// Função para carregar outros
async function carregarOutros() {
  const querySnapshot = await getDocs(collection(db, "outros"));
  outrosSelect.innerHTML = '<option value="">Selecione um item</option>';
  querySnapshot.forEach((doc) => {
    const outro = doc.data();
    const option = document.createElement("option");
    option.value = doc.id;
    option.textContent = `${outro.nome} - R$ ${outro.valor}`;
    option.dataset.preco = outro.valor;
    option.dataset.nome = outro.nome;
    option.dataset.min = outro.minQuantity || 1;
    option.dataset.step = outro.stepQuantity || 1;
    outrosSelect.appendChild(option);
  });
}

// Ajustar input ao escolher um doce
docesSelect.addEventListener("change", () => {
  const selected = docesSelect.selectedOptions[0];
  if (selected && selected.value) {
    const min = parseInt(selected.dataset.min || 1);
    const step = parseInt(selected.dataset.step || 1);

    docesQtd.value = min;
    docesQtd.min = min;
    docesQtd.step = step;
  } else {
    docesQtd.value = "";
    docesQtd.min = 1;
    docesQtd.step = 1;
  }
});

// Ajustar input ao escolher outro
outrosSelect.addEventListener("change", () => {
  const selected = outrosSelect.selectedOptions[0];
  if (selected && selected.value) {
    const min = parseInt(selected.dataset.min || 1);
    const step = parseInt(selected.dataset.step || 1);

    outrosQtd.value = min;
    outrosQtd.min = min;
    outrosQtd.step = step;
  } else {
    outrosQtd.value = "";
    outrosQtd.min = 1;
    outrosQtd.step = 1;
  }
});

// Adicionar item na lista
function adicionarItem(select, qtdInput) {
  const selected = select.selectedOptions[0];
  if (!selected || !selected.value) {
    alert("Selecione um item.");
    return;
  }

  const nome = selected.dataset.nome;
  const preco = parseFloat(selected.dataset.preco);
  const min = parseInt(selected.dataset.min || 1);
  const step = parseInt(selected.dataset.step || 1);
  let quantidade = parseInt(qtdInput.value);

  if (isNaN(quantidade) || quantidade < min || quantidade % step !== 0) {
    alert(`Quantidade inválida. Mínimo: ${min}, em múltiplos de ${step}.`);
    return;
  }

  const item = {
    id: selected.value,
    nome,
    preco,
    quantidade,
  };

  itensSelecionados.push(item);
  renderizarItens();
}

// Renderizar lista de itens
function renderizarItens() {
  itensContainer.innerHTML = "";
  let total = 0;

  itensSelecionados.forEach((item, index) => {
    const li = document.createElement("li");
    li.textContent = `${item.nome} - ${item.quantidade} x R$ ${item.preco.toFixed(2)} = R$ ${(item.quantidade * item.preco).toFixed(2)}`;

    const removerBtn = document.createElement("button");
    removerBtn.textContent = "Remover";
    removerBtn.addEventListener("click", () => {
      itensSelecionados.splice(index, 1);
      renderizarItens();
    });

    li.appendChild(removerBtn);
    itensContainer.appendChild(li);

    total += item.quantidade * item.preco;
  });

  totalPrecoSpan.textContent = total.toFixed(2);
}

// Eventos dos botões
adicionarDocesBtn.addEventListener("click", () =>
  adicionarItem(docesSelect, docesQtd)
);
adicionarOutrosBtn.addEventListener("click", () =>
  adicionarItem(outrosSelect, outrosQtd)
);

// Referências da modal
const modal = document.getElementById("modal-confirm");
const modalItensList = document.getElementById("modal-itens-list");
const modalTotal = document.getElementById("modal-total");
const modalClose = document.getElementById("modal-close");
const confirmarPedidoBtn = document.getElementById("confirmar-pedido");

// Abrir modal ao clicar em Finalizar Pedido
finalizarBtn.addEventListener("click", () => {
  if (itensSelecionados.length === 0) {
    alert("Seu pedido está vazio!");
    return;
  }

  // Limpar lista da modal
  modalItensList.innerHTML = "";
  let total = 0;

  itensSelecionados.forEach(item => {
    const li = document.createElement("li");
    li.textContent = `${item.nome} - ${item.quantidade} x R$ ${item.preco.toFixed(2)} = R$ ${(item.quantidade * item.preco).toFixed(2)}`;
    modalItensList.appendChild(li);
    total += item.quantidade * item.preco;
  });

  modalTotal.textContent = total.toFixed(2);

  // Mostrar modal
  modal.style.display = "flex";
});

// Fechar modal
modalClose.addEventListener("click", () => {
  modal.style.display = "none";
});
window.addEventListener("click", (e) => {
  if (e.target === modal) modal.style.display = "none";
});

// Confirmar pedido e redirecionar para WhatsApp
confirmarPedidoBtn.addEventListener("click", () => {
  const numeroWhatsApp = "5584996255836"; // seu número
  let texto = "Olá! Quero finalizar meu pedido:%0A";
  itensSelecionados.forEach(item => {
    texto += `- ${item.nome} x ${item.quantidade} = R$ ${(item.quantidade * item.preco).toFixed(2)}%0A`;
  });
  texto += `Total: R$ ${itensSelecionados.reduce((acc, i) => acc + i.preco*i.quantidade, 0).toFixed(2)}`;

  window.open(`https://wa.me/${numeroWhatsApp}?text=${texto}`, "_blank");
});

// Carregar os dados do Firebase
carregarDoces();
carregarOutros();

