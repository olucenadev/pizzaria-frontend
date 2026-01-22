document.addEventListener('DOMContentLoaded', ()=>{
  // Detecção automática de ambiente (local vs produção)
  const API_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000/api'
    : 'https://pizzaria-api-prod.up.railway.app/api'; // Alterar para seu URL do Railway
  
  const themeToggle = document.getElementById('themeToggle');
  const cartBtn = document.getElementById('cartBtn');
  const cartModal = document.getElementById('cartModal');
  const cartCount = document.getElementById('cartCount');
  const menuGrid = document.getElementById('menuGrid');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const modalClose = document.querySelector('.modal-close');

  let pizzas = [];
  let cart = [];
  let currentFilter = 'all';

  // Dark mode
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  if(prefersDark) document.body.classList.add('dark');

  themeToggle.addEventListener('click', ()=>{
    document.body.classList.toggle('dark');
    themeToggle.textContent = document.body.classList.contains('dark') ? '☀️' : '🌙';
  });

  // Buscar pizzas da API
  async function loadPizzas(){
    try{
      const res = await fetch(`${API_URL}/pizzas`);
      const data = await res.json();
      if(data.success) {
        pizzas = data.data;
        renderPizzas();
      }
    } catch(err) {
      console.error('Erro ao buscar pizzas:', err);
      showNotification('Erro ao carregar cardápio. Verifique se o servidor está rodando.');
    }
  }

  // Renderizar pizzas
  function renderPizzas(){
    menuGrid.innerHTML = '';
    pizzas.forEach(p=>{
      if(currentFilter !== 'all' && p.category !== currentFilter) return;
      const card = document.createElement('div');
      card.className = 'menu-card';
      card.innerHTML = `
        <div class="menu-image">${p.emoji || '🍕'}</div>
        <h3>${p.name}</h3>
        <p class="menu-desc">${p.description}</p>
        <div class="menu-price">R$ ${p.price.toFixed(2)}</div>
        <button class="menu-btn" onclick="addToCart('${p._id}', '${p.name}', ${p.price})">Adicionar</button>
      `;
      menuGrid.appendChild(card);
    });
  }

  // Filtros
  filterBtns.forEach(btn=>{
    btn.addEventListener('click', ()=>{
      filterBtns.forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderPizzas();
    });
  });

  // Carrinho
  window.addToCart = (id, name, price)=>{
    const existing = cart.find(i=>i.pizzaId===id);
    if(existing) existing.qty++;
    else cart.push({pizzaId:id, name, price, qty:1});
    updateCart();
    showNotification(`${name} adicionado ao carrinho!`);
  };

  function updateCart(){
    cartCount.textContent = cart.reduce((sum, item)=>sum+item.qty, 0);
  }

  function renderCartItems(){
    const cartItems = document.getElementById('cartItems');
    if(cart.length === 0){
      cartItems.innerHTML = '<p style="text-align:center; color:var(--muted-light)">Seu carrinho está vazio</p>';
      return;
    }
    cartItems.innerHTML = cart.map(item=>`
      <div class="cart-item">
        <div class="cart-item-info">
          <h4>${item.name}</h4>
          <p>Qtd: ${item.qty}</p>
        </div>
        <div class="cart-item-price">R$ ${(item.price * item.qty).toFixed(2)}</div>
      </div>
    `).join('');
  }

  function updateCartTotal(){
    const total = cart.reduce((sum, item)=>sum + (item.price * item.qty), 0);
    document.getElementById('cartTotalPrice').textContent = total.toFixed(2);
  }

  async function submitOrder(){
    const btn = event.target;
    const customerName = prompt('Seu nome:');
    const customerPhone = prompt('Seu telefone: (XX) 9XXXX-XXXX');
    const customerAddress = prompt('Seu endereço:');

    if(!customerName || !customerPhone || !customerAddress) {
      showNotification('Preencha todos os campos');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          items: cart.map(i=>({name: i.name, price: i.price, quantity: i.qty})),
          customer: {name: customerName, phone: customerPhone, address: customerAddress},
          paymentMethod: 'dinheiro'
        })
      });

      const data = await res.json();
      if(data.success) {
        showNotification('✅ Pedido enviado com sucesso! ID: ' + data.data._id);
        cart = [];
        updateCart();
        cartModal.classList.add('hidden');
      }
    } catch(err) {
      showNotification('❌ Erro ao enviar pedido');
    }
  }

  cartBtn.addEventListener('click', ()=>{
    cartModal.classList.remove('hidden');
    renderCartItems();
    updateCartTotal();
  });

  modalClose.addEventListener('click', ()=>{
    cartModal.classList.add('hidden');
  });

  cartModal.addEventListener('click', e=>{
    if(e.target === cartModal) cartModal.classList.add('hidden');
  });

  // Função auxiliar para mostrar notificações
  function showNotification(msg) {
    alert(msg);
  }

  // Atualizar botão de pedido
  document.querySelector('.btn-primary').addEventListener('click', submitOrder);

  // Carregar pizzas ao iniciar
  loadPizzas();
});

