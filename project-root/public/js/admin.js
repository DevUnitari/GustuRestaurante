// public/js/admin.js - VERSIÓN MEJORADA PARA PANEL COMPLETO
console.log('👨‍💼 admin.js cargado - Panel completo');

// Función para inicializar cualquier página del panel admin
async function initAdminPage() {
  console.log('🔐 Verificando acceso admin...');
  
  try {
    // Verificar autenticación
    const session = await checkAuth(true);
    if (!session) return;

    // Verificar permisos de administrador
    const isAdmin = await esUsuarioAdmin();
    console.log('¿Es admin?:', isAdmin);
    
    if (!isAdmin) {
      alert('❌ Acceso denegado: Se requiere rol de administrador');
      window.location.href = "../index.html";
      return;
    }

    // Mostrar información del usuario admin
    const { data: { user } } = await window.supabase.auth.getUser();
    const adminWelcome = document.getElementById('adminWelcome');
    if (adminWelcome) {
      adminWelcome.textContent = `Bienvenido, ${user.email}`;
    }

    console.log('✅ Acceso admin verificado correctamente');
    return true;

  } catch (error) {
    console.error('❌ Error en verificación admin:', error);
    alert('❌ Error de autenticación');
    window.location.href = "../login.html";
    return false;
  }
}

// Función específica para el dashboard (si es necesario)
async function initDashboard() {
  const accessGranted = await initAdminPage();
  if (!accessGranted) return;
  
  // Aquí iría la lógica específica del dashboard
  console.log('📊 Dashboard admin inicializado');
}

// Función específica para gestión de mesas
async function initMesas() {
  const accessGranted = await initAdminPage();
  if (!accessGranted) return;
  
  // La lógica específica de mesas está en mesas.html
  console.log('🪑 Gestión de mesas inicializada');
}

// Función específica para gestión de reservas
async function initReservas() {
  const accessGranted = await initAdminPage();
  if (!accessGranted) return;
  
  // La lógica específica de reservas está en reservas.html
  console.log('📅 Gestión de reservas inicializada');
}

// Inicialización automática basada en la página actual
document.addEventListener('DOMContentLoaded', function() {
  const currentPage = window.location.pathname;
  console.log('📍 Página actual:', currentPage);

  if (currentPage.includes('dashboard.html')) {
    initDashboard();
  } else if (currentPage.includes('mesas.html')) {
    initMesas();
  } else if (currentPage.includes('reservas.html')) {
    initReservas();
  } else {
    // Para cualquier otra página del panel
    initAdminPage();
  }
});

// Exportar funciones para uso global
window.initAdminPage = initAdminPage;
window.initDashboard = initDashboard;
window.initMesas = initMesas;
window.initReservas = initReservas;

console.log('✅ admin.js completamente cargado');