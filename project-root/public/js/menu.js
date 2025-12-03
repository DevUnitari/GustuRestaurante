// public/js/menu.js - VERSIÓN CORREGIDA
console.log('🍽️ menu.js cargado - Sistema de menú completo');

let todosLosPlatos = [];
let categorias = [];
let platosFiltrados = [];

// Esperar a que Supabase esté listo
async function waitForSupabase() {
  const maxAttempts = 50;
  const interval = 100;
  
  for (let i = 0; i < maxAttempts; i++) {
    if (window.supabase && window.supabase.auth) {
      console.log('✅ Supabase listo después de', i * interval, 'ms');
      return true;
    }
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  throw new Error('❌ Supabase no se cargó después de ' + (maxAttempts * interval) + 'ms');
}
// En la función initMenu, asegúrate de que espere a Supabase
async function initMenu() {
  console.log('🎯 Inicializando sistema de menú...');
  
  try {
    // Esperar a que Supabase esté listo
    await waitForSupabase();
    
    // Cargar datos en paralelo
    await Promise.all([cargarCategorias(), cargarPlatos()]);
    
    // Configurar event listeners
    document.getElementById('searchInput')?.addEventListener('input', (e) => {
      if (e.target.value.length >= 2 || e.target.value.length === 0) {
        buscarPlatos();
      }
    });
    
    console.log('✅ Sistema de menú inicializado');
    
  } catch (error) {
    console.error('❌ Error inicializando menú:', error);
    mostrarError('Error al cargar el menú. Por favor, recarga la página.');
  }
}

// Cargar categorías desde Supabase
async function cargarCategorias() {
  try {
    console.log('📂 Cargando categorías...');
    
    const { data, error } = await window.supabase
      .from('categorias_platos')
      .select('*')
      .order('nombre_categoria');
    
    if (error) throw error;
    
    categorias = data || [];
    actualizarFiltroCategorias();
    
    document.getElementById('totalCategorias').textContent = categorias.length;
    
    console.log(`✅ ${categorias.length} categorías cargadas`);
    
  } catch (error) {
    console.error('❌ Error cargando categorías:', error);
    throw error;
  }
}

// Cargar platos desde Supabase
async function cargarPlatos() {
  try {
    console.log('📂 Cargando platos...');
    
    const { data, error } = await window.supabase
      .from('platos')
      .select(`
        *,
        categorias_platos (nombre_categoria)
      `)
      .eq('disponible', true)
      .order('nombre');
    
    if (error) throw error;
    
    todosLosPlatos = data || [];
    platosFiltrados = [...todosLosPlatos];
    
    // Actualizar estadísticas
    actualizarEstadisticas();
    
    // Renderizar platos
    renderizarPlatos(platosFiltrados);
    
    console.log(`✅ ${todosLosPlatos.length} platos cargados`);
    
  } catch (error) {
    console.error('❌ Error cargando platos:', error);
    throw error;
  }
}

// Actualizar filtro de categorías en el select
function actualizarFiltroCategorias() {
  const select = document.getElementById('categoriaFilter');
  
  // Limpiar opciones excepto "Todas"
  select.innerHTML = '<option value="all">Todas las categorías</option>';
  
  // Agregar categorías
  categorias.forEach(categoria => {
    const option = document.createElement('option');
    option.value = categoria.id_categoria;
    option.textContent = categoria.nombre_categoria;
    select.appendChild(option);
  });
}

// Actualizar estadísticas del menú
function actualizarEstadisticas() {
  document.getElementById('totalPlatos').textContent = todosLosPlatos.length;
  
  // Calcular precio mínimo
  if (todosLosPlatos.length > 0) {
    const precios = todosLosPlatos.map(p => p.precio).filter(p => p > 0);
    const precioMinimo = Math.min(...precios);
    document.querySelector('.stat-card:nth-child(3) .stat-value').textContent = `S/. ${precioMinimo}`;
  }
}

// Función de búsqueda
function buscarPlatos() {
  const terminoBusqueda = document.getElementById('searchInput').value.toLowerCase().trim();
  const categoriaId = document.getElementById('categoriaFilter').value;
  const orden = document.getElementById('ordenFilter').value;
  
  console.log('🔍 Buscando platos:', { terminoBusqueda, categoriaId, orden });
  
  // Filtrar platos
  platosFiltrados = todosLosPlatos.filter(plato => {
    // Filtro por búsqueda
    const coincideBusqueda = !terminoBusqueda || 
      plato.nombre.toLowerCase().includes(terminoBusqueda) ||
      plato.descripcion.toLowerCase().includes(terminoBusqueda) ||
      plato.categorias_platos.nombre_categoria.toLowerCase().includes(terminoBusqueda);
    
    // Filtro por categoría
    const coincideCategoria = categoriaId === 'all' || plato.id_categoria == categoriaId;
    
    return coincideBusqueda && coincideCategoria;
  });
  
  // Ordenar platos
  ordenarPlatosArray(platosFiltrados, orden);
  
  // Renderizar resultados
  renderizarPlatos(platosFiltrados);
}

// Filtrar por categoría
function filtrarPorCategoria() {
  buscarPlatos();
}

// Ordenar platos
function ordenarPlatos() {
  buscarPlatos();
}

// Función de ordenamiento
function ordenarPlatosArray(platos, criterio) {
  switch (criterio) {
    case 'nombre':
      platos.sort((a, b) => a.nombre.localeCompare(b.nombre));
      break;
    case 'precio_asc':
      platos.sort((a, b) => a.precio - b.precio);
      break;
    case 'precio_desc':
      platos.sort((a, b) => b.precio - a.precio);
      break;
    case 'popularidad':
      // Por ahora ordenar por ID (podría extenderse con campo de popularidad)
      platos.sort((a, b) => b.id_plato - a.id_plato);
      break;
  }
}

// Renderizar platos en el grid
function renderizarPlatos(platos) {
  const grid = document.getElementById('platosGrid');
  const noResults = document.getElementById('noResults');
  
  if (platos.length === 0) {
    grid.innerHTML = '';
    noResults.style.display = 'block';
    return;
  }
  
  noResults.style.display = 'none';
  grid.innerHTML = '';
  
  platos.forEach(plato => {
    const platoCard = document.createElement('div');
    platoCard.className = 'plato-card';
    platoCard.onclick = () => mostrarDetallePlato(plato);
    
    platoCard.innerHTML = `
      ${plato.imagen_url ? 
        `<img src="${plato.imagen_url}" alt="${plato.nombre}" class="plato-imagen" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">` : 
        ''
      }
      <div class="plato-imagen-placeholder" style="${plato.imagen_url ? 'display: none' : 'display: flex'}">
        🍽️
      </div>
      <div class="plato-info">
        <div class="plato-header">
          <h3 class="plato-nombre">${plato.nombre}</h3>
          <div class="plato-precio">S/. ${plato.precio}</div>
        </div>
        <p class="plato-descripcion">${plato.descripcion || 'Delicioso plato preparado con ingredientes frescos y de la más alta calidad.'}</p>
        <div class="plato-metadata">
          <span class="plato-categoria">${plato.categorias_platos.nombre_categoria}</span>
          <div class="plato-disponibilidad ${plato.disponible ? 'disponible' : 'no-disponible'}">
            ${plato.disponible ? '✅ Disponible' : '❌ No disponible'}
          </div>
        </div>
      </div>
    `;
    
    grid.appendChild(platoCard);
  });
}

// Mostrar detalle del plato (modal)
function mostrarDetallePlato(plato) {
  const modalHTML = `
    <div class="modal-overlay" onclick="cerrarModal()">
      <div class="modal-content" onclick="event.stopPropagation()">
        <div class="modal-header">
          <h2>${plato.nombre}</h2>
          <button class="modal-close" onclick="cerrarModal()">×</button>
        </div>
        <div class="modal-body">
          <div class="plato-detalle-imagen">
            ${plato.imagen_url ? 
              `<img src="${plato.imagen_url}" alt="${plato.nombre}">` : 
              '<div class="imagen-placeholder">🍽️</div>'
            }
          </div>
          <div class="plato-detalle-info">
            <div class="precio-detalle">S/. ${plato.precio}</div>
            <div class="categoria-detalle">${plato.categorias_platos.nombre_categoria}</div>
            <p class="descripcion-detalle">${plato.descripcion || 'Este plato especial está preparado con los mejores ingredientes seleccionados cuidadosamente por nuestro chef.'}</p>
            <div class="disponibilidad-detalle ${plato.disponible ? 'disponible' : 'no-disponible'}">
              ${plato.disponible ? '✅ Disponible para pedido' : '❌ Temporalmente no disponible'}
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button onclick="cerrarModal()" class="btn btn-secondary">Cerrar</button>
          ${plato.disponible ? `
            <button onclick="agregarAPedido(${plato.id_plato})" class="btn btn-primary">
              🛒 Agregar a mi pedido
            </button>
          ` : ''}
        </div>
      </div>
    </div>
  `;
  
  // Agregar modal al body
  const modalContainer = document.createElement('div');
  modalContainer.innerHTML = modalHTML;
  modalContainer.id = 'platoModal';
  document.body.appendChild(modalContainer);
  
  // Agregar estilos del modal si no existen
  if (!document.getElementById('modalStyles')) {
    const styles = document.createElement('style');
    styles.id = 'modalStyles';
    styles.textContent = `
      .modal-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0,0,0,0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        padding: 20px;
      }
      .modal-content {
        background: white;
        border-radius: 15px;
        max-width: 600px;
        width: 100%;
        max-height: 90vh;
        overflow-y: auto;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
      }
      .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 20px;
        border-bottom: 1px solid #e9ecef;
      }
      .modal-header h2 {
        margin: 0;
        color: #2c3e50;
      }
      .modal-close {
        background: none;
        border: none;
        font-size: 2em;
        cursor: pointer;
        color: #7f8c8d;
      }
      .modal-body {
        padding: 20px;
      }
      .plato-detalle-imagen {
        width: 100%;
        height: 250px;
        border-radius: 10px;
        overflow: hidden;
        margin-bottom: 20px;
      }
      .plato-detalle-imagen img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .imagen-placeholder {
        width: 100%;
        height: 100%;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 4em;
      }
      .precio-detalle {
        font-size: 2em;
        font-weight: bold;
        color: #27ae60;
        margin-bottom: 10px;
      }
      .categoria-detalle {
        display: inline-block;
        background: #e3f2fd;
        color: #1976d2;
        padding: 6px 15px;
        border-radius: 20px;
        font-weight: 600;
        margin-bottom: 15px;
      }
      .descripcion-detalle {
        color: #7f8c8d;
        line-height: 1.6;
        margin-bottom: 15px;
      }
      .modal-footer {
        padding: 20px;
        border-top: 1px solid #e9ecef;
        display: flex;
        gap: 10px;
        justify-content: flex-end;
      }
    `;
    document.head.appendChild(styles);
  }
}

// Cerrar modal
function cerrarModal() {
  const modal = document.getElementById('platoModal');
  if (modal) {
    modal.remove();
  }
}

// Agregar plato al pedido (para futura integración)
function agregarAPedido(idPlato) {
  // Por ahora solo mostrar mensaje
  alert('🍽️ Esta funcionalidad se integrará pronto con el sistema de reservas');
  cerrarModal();
}

// Mostrar error
function mostrarError(mensaje) {
  const grid = document.getElementById('platosGrid');
  grid.innerHTML = `
    <div class="error-message">
      <h3>❌ Error</h3>
      <p>${mensaje}</p>
      <button onclick="initMenu()" class="btn btn-primary">🔄 Reintentar</button>
    </div>
  `;
}

// Inicializar cuando se cargue la página
document.addEventListener('DOMContentLoaded', initMenu);