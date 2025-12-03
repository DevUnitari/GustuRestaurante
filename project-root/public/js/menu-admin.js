// public/js/menu-admin.js - VERSIÓN CORREGIDA Y MEJORADA
console.log('🍽️ menu-admin.js cargado - Sistema de administración de menú');

let todosLosPlatos = [];
let todasLasCategorias = [];
let platosFiltrados = [];
let editandoPlato = false;
let editandoCategoria = false;

// Inicializar sistema de administración de menú
async function initMenuAdmin() {
  console.log('🎯 Inicializando administración de menú...');
  
  try {
    // Verificar autenticación y permisos
    const session = await checkAuth(true);
    if (!session) return;

    const isAdmin = await esUsuarioAdmin();
    if (!isAdmin) {
      showStatusMessage('❌ Acceso denegado: Se requiere rol de administrador', 'error');
      setTimeout(() => window.location.href = "../index.html", 2000);
      return;
    }

    // Mostrar bienvenida
    const { data: { user } } = await window.supabase.auth.getUser();
    if (user) {
      let displayName = user.email;
      try {
        const { data: profile } = await window.supabase
          .from('profiles')
          .select('full_name')
          .eq('user_id', user.id)
          .single();
        if (profile?.full_name) displayName = profile.full_name;
      } catch (error) {
        console.warn('No se pudo obtener el perfil:', error);
      }
      const adminWelcome = document.getElementById('adminWelcome');
      if (adminWelcome) adminWelcome.textContent = `Bienvenido, ${displayName}`;
    }

    // Configurar event listeners
    configurarEventListeners();
    
    // Cargar datos iniciales
    await cargarDatosIniciales();
    
    console.log('✅ Administración de menú inicializada');
    
  } catch (error) {
    console.error('❌ Error inicializando administración de menú:', error);
    showStatusMessage('❌ Error al cargar el sistema de menú', 'error');
  }
}

// Configurar event listeners
function configurarEventListeners() {
  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tabId = e.target.getAttribute('data-tab');
      abrirTab(tabId);
    });
  });

  // Formularios
  const platoForm = document.getElementById('platoForm');
  if (platoForm) {
    platoForm.addEventListener('submit', guardarPlato);
  }

  const categoriaForm = document.getElementById('categoriaForm');
  if (categoriaForm) {
    categoriaForm.addEventListener('submit', guardarCategoria);
  }
  
  // Preview de imagen
  const imagenPlato = document.getElementById('imagenPlato');
  if (imagenPlato) {
    imagenPlato.addEventListener('change', mostrarPreviewImagen);
  }
}

// Cargar datos iniciales
async function cargarDatosIniciales() {
  try {
    await Promise.all([
      cargarCategorias(),
      cargarPlatos(),
      cargarEstadisticas()
    ]);
  } catch (error) {
    console.error('❌ Error cargando datos iniciales:', error);
    throw error;
  }
}

// Cambiar pestaña
function abrirTab(tabId) {
  // Ocultar todos los contenidos
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.remove('active');
  });
  
  // Mostrar contenido seleccionado
  const targetTab = document.getElementById(tabId);
  if (targetTab) {
    targetTab.classList.add('active');
  }
  
  // Actualizar botones activos
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  
  const activeBtn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
  if (activeBtn) {
    activeBtn.classList.add('active');
  }
}

// ==================== GESTIÓN DE PLATOS ====================

// Cargar platos
async function cargarPlatos() {
  try {
    toggleButtonLoading('btnActualizarPlatos', true);
    
    console.log('📂 Cargando platos...');
    
    const { data: platos, error } = await window.supabase
      .from('platos')
      .select(`
        *,
        categorias_platos (nombre_categoria)
      `)
      .order('nombre');
    
    if (error) throw error;
    
    todosLosPlatos = platos || [];
    platosFiltrados = [...todosLosPlatos];
    
    renderizarPlatos(platosFiltrados);
    toggleButtonLoading('btnActualizarPlatos', false);
    
    console.log(`✅ ${todosLosPlatos.length} platos cargados`);
    
  } catch (error) {
    console.error('❌ Error cargando platos:', error);
    const tbody = document.getElementById('platosTableBody');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: #e74c3c;">❌ Error cargando platos</td></tr>';
    }
    toggleButtonLoading('btnActualizarPlatos', false);
    showStatusMessage('❌ Error al cargar los platos', 'error');
  }
}

// Renderizar platos en tabla
function renderizarPlatos(platos) {
  const tbody = document.getElementById('platosTableBody');
  if (!tbody) return;

  tbody.innerHTML = '';

  if (platos.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: #7f8c8d;">No hay platos registrados</td></tr>';
    return;
  }

  platos.forEach(plato => {
    const tr = document.createElement('tr');
    
    // Formatear ingredientes (mostrar solo primeros 2)
    const ingredientes = plato.ingredientes ? 
      plato.ingredientes.split(',').slice(0, 2).join(', ') + (plato.ingredientes.split(',').length > 2 ? '...' : '') : 
      'N/A';
    
    tr.innerHTML = `
      <td><strong>#${plato.id_plato}</strong></td>
      <td class="plato-imagen-cell">
        ${plato.imagen_url ? 
          `<img src="${plato.imagen_url}" alt="${plato.nombre}" class="plato-imagen-table" onerror="this.style.display='none';">` : 
          '<div class="plato-imagen-placeholder">🍽️</div>'
        }
      </td>
      <td>
        <div class="plato-nombre-cell">
          <strong>${plato.nombre}</strong>
          ${plato.descripcion ? `<div class="plato-descripcion-small">${plato.descripcion.substring(0, 50)}...</div>` : ''}
        </div>
      </td>
      <td><strong>S/. ${plato.precio}</strong></td>
      <td>
        <span class="categoria-badge">
          ${plato.categorias_platos?.nombre_categoria || 'N/A'}
        </span>
      </td>
      <td class="ingredientes-cell" title="${plato.ingredientes || ''}">${ingredientes}</td>
      <td>${plato.tiempo_preparacion || 'N/A'} min</td>
      <td>
        <span class="status-badge ${plato.disponible ? 'status-disponible' : 'status-no-disponible'}">
          ${plato.disponible ? '✅ Disponible' : '❌ No Disponible'}
        </span>
      </td>
      <td>
        <div class="action-buttons">
          <button onclick="editarPlato(${plato.id_plato})" class="btn btn-warning btn-sm" title="Editar plato">
            ✏️
          </button>
          <button onclick="eliminarPlato(${plato.id_plato})" class="btn btn-danger btn-sm" title="Eliminar plato">
            🗑️
          </button>
        </div>
      </td>
    `;
    
    tbody.appendChild(tr);
  });
}

// Filtrar platos por estado
function filtrarPlatos(estado) {
  // Actualizar botones de filtro
  document.querySelectorAll('.btn-filter').forEach(btn => {
    btn.classList.remove('active');
  });
  
  const activeFilterBtn = document.querySelector(`.btn-filter[data-filter="${estado}"]`);
  if (activeFilterBtn) {
    activeFilterBtn.classList.add('active');
  }
  
  if (!estado) {
    platosFiltrados = [...todosLosPlatos];
  } else {
    if (estado === 'disponible') {
      platosFiltrados = todosLosPlatos.filter(plato => plato.disponible === true);
    } else if (estado === 'no_disponible') {
      platosFiltrados = todosLosPlatos.filter(plato => plato.disponible === false);
    }
  }
  
  renderizarPlatos(platosFiltrados);
}

// Guardar plato (crear o actualizar)
// REEMPLAZAR la función guardarPlato
async function guardarPlato(event) {
  event.preventDefault();
  console.log('💾 Guardando plato...');

  const id = document.getElementById('platoId').value;
  const nombre = document.getElementById('nombrePlato').value;
  const precio = parseFloat(document.getElementById('precioPlato').value);
  const categoriaId = document.getElementById('categoriaPlato').value;
  const descripcion = document.getElementById('descripcionPlato').value;
  const ingredientes = document.getElementById('ingredientesPlato').value;
  const tiempoPreparacion = document.getElementById('tiempoPreparacionPlato').value;
  const nivelDificultad = document.getElementById('nivelDificultadPlato').value;
  const estadoSelect = document.getElementById('estadoPlato').value;
  const imagenInput = document.getElementById('imagenPlato');

  // Validaciones básicas
  if (!nombre || !precio || !categoriaId) {
    showStatusMessage('❌ Por favor completa todos los campos obligatorios', 'error');
    return;
  }

  // Validar precio
  if (isNaN(precio) || precio <= 0) {
    showStatusMessage('❌ El precio debe ser un número positivo', 'error');
    return;
  }

  toggleButtonLoading('btnSubmitPlato', true);

  try {
    // SUBIR IMAGEN (si hay archivo nuevo)
    let imagen_url = null;
    let imagenAnterior = null;
    
    // Si estamos editando y hay imagen actual, guardar referencia
    if (editandoPlato && id) {
      const { data: platoActual } = await window.supabase
        .from('platos')
        .select('imagen_url')
        .eq('id_plato', id)
        .single();
      
      if (platoActual) imagenAnterior = platoActual.imagen_url;
    }

    // Si se seleccionó nueva imagen
    if (imagenInput.files[0]) {
      const file = imagenInput.files[0];
      
      // Validar tipo de archivo
      const tiposPermitidos = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
      if (!tiposPermitidos.includes(file.type)) {
        throw new Error('Formato de imagen no válido. Usa JPEG, PNG o WebP');
      }

      // Validar tamaño (máximo 5MB)
      const maxSize = 5 * 1024 * 1024; // 5MB
      if (file.size > maxSize) {
        throw new Error('La imagen es demasiado grande. Máximo 5MB');
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
      const filePath = `platos/${fileName}`;
      
      // Subir imagen a Supabase Storage
      const { error: uploadError } = await window.supabase.storage
        .from('platos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });
      
      if (uploadError) throw uploadError;
      
      // Obtener URL pública
      const { data: { publicUrl } } = window.supabase.storage
        .from('platos')
        .getPublicUrl(filePath);
      
      imagen_url = publicUrl;
      
      // Eliminar imagen anterior si existe
      if (imagenAnterior) {
        const nombreArchivoAnterior = imagenAnterior.split('/').pop();
        if (nombreArchivoAnterior) {
          await window.supabase.storage
            .from('platos')
            .remove([`platos/${nombreArchivoAnterior}`])
            .catch(console.error); // No bloquear si falla eliminar
        }
      }
    } else if (editandoPlato) {
      // Si no hay nueva imagen pero estamos editando, mantener la existente
      imagen_url = imagenAnterior;
    }

    // CREAR OBJETO PLATO
    const platoData = {
      nombre,
      precio,
      id_categoria: parseInt(categoriaId),
      disponible: estadoSelect === 'disponible'
    };

    // Agregar campos opcionales solo si tienen valor
    if (descripcion && descripcion.trim() !== '') {
      platoData.descripcion = descripcion;
    }
    
    if (ingredientes && ingredientes.trim() !== '') {
      platoData.ingredientes = ingredientes;
    }
    
    if (tiempoPreparacion && !isNaN(tiempoPreparacion)) {
      platoData.tiempo_preparacion = parseInt(tiempoPreparacion);
    }
    
    if (nivelDificultad && nivelDificultad.trim() !== '') {
      platoData.nivel_dificultad = nivelDificultad;
    }
    
    // Agregar imagen (puede ser null, nueva o anterior)
    if (imagen_url !== null) {
      platoData.imagen_url = imagen_url;
    } else if (editandoPlato) {
      // Si estamos editando y no queremos imagen, mantener null
      platoData.imagen_url = null;
    }

    // GUARDAR EN BASE DE DATOS
    let error;
    if (editandoPlato) {
      // Actualizar plato existente
      ({ error } = await window.supabase
        .from('platos')
        .update(platoData)
        .eq('id_plato', id));
    } else {
      // Crear nuevo plato
      ({ error } = await window.supabase
        .from('platos')
        .insert([platoData]));
    }

    if (error) throw error;

    showStatusMessage(
      `✅ Plato ${editandoPlato ? 'actualizado' : 'creado'} correctamente`, 
      'success'
    );
    
    resetPlatoForm();
    await cargarPlatos();
    await cargarEstadisticas();

  } catch (error) {
    console.error('❌ Error guardando plato:', error);
    showStatusMessage(`❌ Error: ${error.message}`, 'error');
  } finally {
    toggleButtonLoading('btnSubmitPlato', false);
  }
}

// Editar plato
async function editarPlato(idPlato) {
  try {
    const { data: plato, error } = await window.supabase
      .from('platos')
      .select('*')
      .eq('id_plato', idPlato)
      .single();

    if (error) throw error;

    // Rellenar formulario
    document.getElementById('platoId').value = plato.id_plato;
    document.getElementById('nombrePlato').value = plato.nombre;
    document.getElementById('precioPlato').value = plato.precio;
    document.getElementById('categoriaPlato').value = plato.id_categoria;
    document.getElementById('descripcionPlato').value = plato.descripcion || '';
    document.getElementById('ingredientesPlato').value = plato.ingredientes || '';
    document.getElementById('tiempoPreparacionPlato').value = plato.tiempo_preparacion || '';

    // Cambiar a modo edición
    editandoPlato = true;
    const formPlatoTitle = document.getElementById('formPlatoTitle');
    if (formPlatoTitle) {
      formPlatoTitle.textContent = '✏️ Editar Plato';
    }
    const btnSubmitPlatoText = document.getElementById('btnSubmitPlatoText');
    if (btnSubmitPlatoText) {
      btnSubmitPlatoText.textContent = '💾 Actualizar Plato';
    }
    const btnCancelPlato = document.getElementById('btnCancelPlato');
    if (btnCancelPlato) {
      btnCancelPlato.style.display = 'inline-block';
    }

    // Scroll al formulario
    const formSection = document.querySelector('.form-section');
    if (formSection) {
      formSection.scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
      });
    }

  } catch (error) {
    console.error('❌ Error cargando plato para editar:', error);
    showStatusMessage('❌ Error al cargar el plato para editar', 'error');
  }
}

// Eliminar plato
async function eliminarPlato(idPlato) {
  const plato = todosLosPlatos.find(p => p.id_plato === idPlato);
  if (!plato) return;

  if (!confirm(`¿Estás seguro de que quieres eliminar el plato "${plato.nombre}"? Esta acción no se puede deshacer.`)) {
    return;
  }

  try {
    const { error } = await window.supabase
      .from('platos')
      .delete()
      .eq('id_plato', idPlato);

    if (error) throw error;

    showStatusMessage('✅ Plato eliminado correctamente', 'success');
    await cargarPlatos();
    await cargarEstadisticas();

  } catch (error) {
    console.error('❌ Error eliminando plato:', error);
    showStatusMessage('❌ Error al eliminar el plato: ' + error.message, 'error');
  }
}

// Resetear formulario de plato
function resetPlatoForm() {
  editandoPlato = false;
  const platoForm = document.getElementById('platoForm');
  if (platoForm) {
    platoForm.reset();
  }
  document.getElementById('platoId').value = '';
  const formPlatoTitle = document.getElementById('formPlatoTitle');
  if (formPlatoTitle) {
    formPlatoTitle.textContent = '🆕 Agregar Nuevo Plato';
  }
  const btnSubmitPlatoText = document.getElementById('btnSubmitPlatoText');
  if (btnSubmitPlatoText) {
    btnSubmitPlatoText.textContent = '✅ Agregar Plato';
  }
  const btnCancelPlato = document.getElementById('btnCancelPlato');
  if (btnCancelPlato) {
    btnCancelPlato.style.display = 'none';
  }
  const imagenPreview = document.getElementById('imagenPreview');
  if (imagenPreview) {
    imagenPreview.style.display = 'none';
  }
  const imagenPlato = document.getElementById('imagenPlato');
  if (imagenPlato) {
    imagenPlato.value = '';
  }
}

// Mostrar preview de imagen
function mostrarPreviewImagen(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const imagenPreviewImg = document.getElementById('imagenPreviewImg');
      if (imagenPreviewImg) {
        imagenPreviewImg.src = e.target.result;
      }
      const imagenPreview = document.getElementById('imagenPreview');
      if (imagenPreview) {
        imagenPreview.style.display = 'block';
      }
    };
    reader.readAsDataURL(file);
  }
}

// ==================== GESTIÓN DE CATEGORÍAS ====================

// Cargar categorías
async function cargarCategorias() {
  try {
    toggleButtonLoading('btnActualizarCategorias', true);
    
    console.log('📂 Cargando categorías...');
    
    const { data: categorias, error } = await window.supabase
      .from('categorias_platos')
      .select('*')
      .order('nombre_categoria');
    
    if (error) throw error;
    
    todasLasCategorias = categorias || [];
    
    // Actualizar select de categorías en formulario de platos
    actualizarSelectCategorias();
    
    // Renderizar categorías en tabla
    renderizarCategorias(todasLasCategorias);
    
    toggleButtonLoading('btnActualizarCategorias', false);
    
    console.log(`✅ ${todasLasCategorias.length} categorías cargadas`);
    
  } catch (error) {
    console.error('❌ Error cargando categorías:', error);
    const tbody = document.getElementById('categoriasTableBody');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #e74c3c;">❌ Error cargando categorías</td></tr>';
    }
    toggleButtonLoading('btnActualizarCategorias', false);
    showStatusMessage('❌ Error al cargar las categorías', 'error');
  }
}

// Actualizar select de categorías
function actualizarSelectCategorias() {
  const select = document.getElementById('categoriaPlato');
  if (!select) return;
  
  select.innerHTML = '<option value="">Selecciona una categoría</option>';
  
  todasLasCategorias.forEach(categoria => {
    const option = document.createElement('option');
    option.value = categoria.id_categoria;
    option.textContent = categoria.nombre_categoria;
    select.appendChild(option);
  });
}

// Renderizar categorías en tabla
function renderizarCategorias(categorias) {
  const tbody = document.getElementById('categoriasTableBody');
  if (!tbody) return;

  tbody.innerHTML = '';

  if (categorias.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #7f8c8d;">No hay categorías registradas</td></tr>';
    return;
  }

  categorias.forEach(categoria => {
    // Contar platos en esta categoría
    const platosEnCategoria = todosLosPlatos.filter(p => p.id_categoria === categoria.id_categoria).length;
    
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>#${categoria.id_categoria}</strong></td>
      <td>${categoria.icono || '📂'}</td>
      <td>
        <div class="categoria-nombre-cell">
          <strong>${categoria.nombre_categoria}</strong>
        </div>
      </td>
      <td>${categoria.descripcion || 'Sin descripción'}</td>
      <td>
        <span class="platos-count ${platosEnCategoria > 0 ? 'has-platos' : ''}">
          ${platosEnCategoria} plato(s)
        </span>
      </td>
      <td>
        <div class="action-buttons">
          <button onclick="editarCategoria(${categoria.id_categoria})" class="btn btn-warning btn-sm" title="Editar categoría">
            ✏️
          </button>
          ${platosEnCategoria === 0 ? `
            <button onclick="eliminarCategoria(${categoria.id_categoria})" class="btn btn-danger btn-sm" title="Eliminar categoría">
              🗑️
            </button>
          ` : `
            <button class="btn btn-disabled btn-sm" title="No se puede eliminar - Tiene platos asociados" disabled>
              🔒
            </button>
          `}
        </div>
      </td>
    `;
    
    tbody.appendChild(tr);
  });
}

// Guardar categoría
async function guardarCategoria(event) {
  event.preventDefault();
  console.log('💾 Guardando categoría...');

  const id = document.getElementById('categoriaId').value;
  const nombre = document.getElementById('nombreCategoria').value;
  const descripcion = document.getElementById('descripcionCategoria').value;
  const icono = document.getElementById('iconoCategoria').value;

  // Validaciones
  if (!nombre) {
    showStatusMessage('❌ El nombre de la categoría es obligatorio', 'error');
    return;
  }

  toggleButtonLoading('btnSubmitCategoria', true);

  try {
    const categoriaData = {
      nombre_categoria: nombre,
      descripcion: descripcion || null,
      icono: icono || null
    };

    let error;
    if (editandoCategoria) {
      // Actualizar categoría existente
      ({ error } = await window.supabase
        .from('categorias_platos')
        .update(categoriaData)
        .eq('id_categoria', id));
    } else {
      // Crear nueva categoría
      ({ error } = await window.supabase
        .from('categorias_platos')
        .insert([categoriaData]));
    }

    if (error) throw error;

    showStatusMessage(`✅ Categoría ${editandoCategoria ? 'actualizada' : 'creada'} correctamente`, 'success');
    resetCategoriaForm();
    await cargarCategorias();
    await cargarEstadisticas();

  } catch (error) {
    console.error('❌ Error guardando categoría:', error);
    showStatusMessage(`❌ Error: ${error.message}`, 'error');
  } finally {
    toggleButtonLoading('btnSubmitCategoria', false);
  }
}

// Editar categoría
async function editarCategoria(idCategoria) {
  try {
    const { data: categoria, error } = await window.supabase
      .from('categorias_platos')
      .select('*')
      .eq('id_categoria', idCategoria)
      .single();

    if (error) throw error;

    // Rellenar formulario
    document.getElementById('categoriaId').value = categoria.id_categoria;
    document.getElementById('nombreCategoria').value = categoria.nombre_categoria;
    document.getElementById('descripcionCategoria').value = categoria.descripcion || '';
    document.getElementById('iconoCategoria').value = categoria.icono || '';

    // Cambiar a modo edición
    editandoCategoria = true;
    const formCategoriaTitle = document.getElementById('formCategoriaTitle');
    if (formCategoriaTitle) {
      formCategoriaTitle.textContent = '✏️ Editar Categoría';
    }
    const btnSubmitCategoriaText = document.getElementById('btnSubmitCategoriaText');
    if (btnSubmitCategoriaText) {
      btnSubmitCategoriaText.textContent = '💾 Actualizar Categoría';
    }
    const btnCancelCategoria = document.getElementById('btnCancelCategoria');
    if (btnCancelCategoria) {
      btnCancelCategoria.style.display = 'inline-block';
    }

    // Scroll al formulario
    const formSection = document.querySelector('#categorias .form-section');
    if (formSection) {
      formSection.scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
      });
    }

  } catch (error) {
    console.error('❌ Error cargando categoría para editar:', error);
    showStatusMessage('❌ Error al cargar la categoría para editar', 'error');
  }
}

// Eliminar categoría
async function eliminarCategoria(idCategoria) {
  const categoria = todasLasCategorias.find(c => c.id_categoria === idCategoria);
  if (!categoria) return;

  if (!confirm(`¿Estás seguro de que quieres eliminar la categoría "${categoria.nombre_categoria}"? Esta acción no se puede deshacer.`)) {
    return;
  }

  try {
    const { error } = await window.supabase
      .from('categorias_platos')
      .delete()
      .eq('id_categoria', idCategoria);

    if (error) throw error;

    showStatusMessage('✅ Categoría eliminada correctamente', 'success');
    await cargarCategorias();
    await cargarEstadisticas();

  } catch (error) {
    console.error('❌ Error eliminando categoría:', error);
    showStatusMessage('❌ Error al eliminar la categoría: ' + error.message, 'error');
  }
}

// Resetear formulario de categoría
function resetCategoriaForm() {
  editandoCategoria = false;
  const categoriaForm = document.getElementById('categoriaForm');
  if (categoriaForm) {
    categoriaForm.reset();
  }
  document.getElementById('categoriaId').value = '';
  const formCategoriaTitle = document.getElementById('formCategoriaTitle');
  if (formCategoriaTitle) {
    formCategoriaTitle.textContent = '🆕 Agregar Nueva Categoría';
  }
  const btnSubmitCategoriaText = document.getElementById('btnSubmitCategoriaText');
  if (btnSubmitCategoriaText) {
    btnSubmitCategoriaText.textContent = '✅ Agregar Categoría';
  }
  const btnCancelCategoria = document.getElementById('btnCancelCategoria');
  if (btnCancelCategoria) {
    btnCancelCategoria.style.display = 'none';
  }
}

// ==================== ESTADÍSTICAS ====================

// Cargar estadísticas
async function cargarEstadisticas() {
  try {
    const totalPlatos = todosLosPlatos.length;
    const platosDisponibles = todosLosPlatos.filter(p => p.disponible === true).length;
    const totalCategorias = todasLasCategorias.length;
    
    // Calcular precio promedio
    const precios = todosLosPlatos.map(p => p.precio).filter(p => p > 0);
    const precioPromedio = precios.length > 0 ? 
      (precios.reduce((a, b) => a + b, 0) / precios.length).toFixed(2) : 0;

    const totalPlatosElement = document.getElementById('totalPlatos');
    if (totalPlatosElement) {
      totalPlatosElement.textContent = totalPlatos;
    }
    const platosDisponiblesElement = document.getElementById('platosDisponibles');
    if (platosDisponiblesElement) {
      platosDisponiblesElement.textContent = platosDisponibles;
    }
    const totalCategoriasElement = document.getElementById('totalCategorias');
    if (totalCategoriasElement) {
      totalCategoriasElement.textContent = totalCategorias;
    }
    const precioPromedioElement = document.getElementById('precioPromedio');
    if (precioPromedioElement) {
      precioPromedioElement.textContent = `S/. ${precioPromedio}`;
    }

  } catch (error) {
    console.error('❌ Error cargando estadísticas:', error);
  }
}

// ==================== FUNCIONES AUXILIARES ====================

// Función para mostrar mensajes de estado
function showStatusMessage(message, type = 'info', autoHide = 5000) {
  const statusElement = document.getElementById('statusMessage');
  if (!statusElement) return;
  
  statusElement.textContent = message;
  statusElement.className = `status-message status-${type}`;
  statusElement.style.display = 'block';
  
  if (autoHide) {
    setTimeout(() => {
      statusElement.style.display = 'none';
    }, autoHide);
  }
}
// Función para cargar pedidos reales
async function cargarPedidos() {
  try {
    toggleButtonLoading('btnActualizarPedidos', true);
    
    console.log('📦 Cargando pedidos...');
    
    const { data: pedidos, error } = await window.supabase
      .from('pedidos')
      .select(`
        *,
        reservas (
          id,
          user_id,
          fecha_inicio,
          mesas (numero),
          profiles (full_name, email)
        ),
        detalle_pedido (
          cantidad,
          subtotal,
          platos (nombre, precio)
        )
      `)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    renderizarPedidos(pedidos);
    toggleButtonLoading('btnActualizarPedidos', false);
    
  } catch (error) {
    console.error('❌ Error cargando pedidos:', error);
    const tbody = document.getElementById('pedidosTableBody');
    if (tbody) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: #e74c3c;">❌ Error cargando pedidos</td></tr>';
    }
    toggleButtonLoading('btnActualizarPedidos', false);
    showStatusMessage('❌ Error al cargar los pedidos', 'error');
  }
}
// Función para renderizar pedidos
function renderizarPedidos(pedidos) {
  const tbody = document.getElementById('pedidosTableBody');
  if (!tbody) return;

  tbody.innerHTML = '';

  if (!pedidos || pedidos.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: #7f8c8d;">No hay pedidos activos</td></tr>';
    return;
  }

  pedidos.forEach(pedido => {
    const fecha = new Date(pedido.created_at);
    const cliente = pedido.reservas?.profiles?.full_name || pedido.reservas?.profiles?.email || 'Cliente';
    const mesa = pedido.reservas?.mesas?.numero || 'N/A';
    
    // Obtener lista de platos
    const platos = pedido.detalle_pedido.map(detalle => 
      `${detalle.platos.nombre} x${detalle.cantidad}`
    ).join(', ');

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>#${pedido.id_pedido}</strong></td>
      <td>Reserva #${pedido.id_reserva} (Mesa ${mesa})</td>
      <td>${cliente}</td>
      <td>${platos}</td>
      <td><strong>S/. ${pedido.total}</strong></td>
      <td><span class="status-badge status-${pedido.estado}">${pedido.estado}</span></td>
      <td>${fecha.toLocaleString('es-ES')}</td>
      <td>
        <div class="action-buttons">
          <button onclick="cambiarEstadoPedido(${pedido.id_pedido}, 'preparando')" class="btn btn-warning btn-sm" title="En preparación">
            👨‍🍳
          </button>
          <button onclick="cambiarEstadoPedido(${pedido.id_pedido}, 'listo')" class="btn btn-success btn-sm" title="Marcar como listo">
            ✅
          </button>
          <button onclick="verDetallesPedido(${pedido.id_pedido})" class="btn btn-info btn-sm" title="Ver detalles">
            👁️
          </button>
        </div>
      </td>
    `;
    
    tbody.appendChild(tr);
  });
}
// Función para cambiar estado del pedido
async function cambiarEstadoPedido(idPedido, nuevoEstado) {
  try {
    const { error } = await window.supabase
      .from('pedidos')
      .update({ estado: nuevoEstado })
      .eq('id_pedido', idPedido);

    if (error) throw error;

    showStatusMessage(`✅ Pedido #${idPedido} actualizado a: ${nuevoEstado}`, 'success');
    await cargarPedidos();

  } catch (error) {
    console.error('❌ Error cambiando estado del pedido:', error);
    showStatusMessage('❌ Error al cambiar estado del pedido', 'error');
  }
}
// Función para ver detalles del pedido
async function verDetallesPedido(idPedido) {
  try {
    const { data: pedido, error } = await window.supabase
      .from('pedidos')
      .select(`
        *,
        detalle_pedido (
          cantidad,
          subtotal,
          platos (nombre, precio)
        )
      `)
      .eq('id_pedido', idPedido)
      .single();

    if (error) throw error;

    const detalles = pedido.detalle_pedido.map(detalle => 
      `${detalle.platos.nombre} x${detalle.cantidad} - S/. ${detalle.subtotal}`
    ).join('\n');

    alert(`📋 Detalles del Pedido #${idPedido}\n\n${detalles}\n\n💵 Total: S/. ${pedido.total}`);

  } catch (error) {
    console.error('❌ Error cargando detalles del pedido:', error);
    showStatusMessage('❌ Error al cargar detalles del pedido', 'error');
  }
}
// Función auxiliar para loading de botones
function toggleButtonLoading(buttonId, isLoading) {
  const button = document.getElementById(buttonId);
  if (!button) return;
  
  const textSpan = document.getElementById(buttonId + 'Text');
  const loadingSpan = document.getElementById(buttonId + 'Loading');
  
  if (isLoading) {
    button.disabled = true;
    if (textSpan) textSpan.style.display = 'none';
    if (loadingSpan) loadingSpan.style.display = 'inline';
  } else {
    button.disabled = false;
    if (textSpan) textSpan.style.display = 'inline';
    if (loadingSpan) loadingSpan.style.display = 'none';
  }
}

// Inicializar cuando se cargue la página
document.addEventListener('DOMContentLoaded', initMenuAdmin);