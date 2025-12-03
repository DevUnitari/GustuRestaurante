// public/js/auth.js - VERSIÓN PROFESIONAL CON ROLES EN BD
console.log('🔐 auth.js cargado - Versión profesional');

// Función para esperar a que Supabase esté listo
async function ensureSupabase() {
  const maxAttempts = 50;
  const interval = 100;
  
  for (let i = 0; i < maxAttempts; i++) {
    if (window.supabase && window.supabase.auth) {
      console.log('✅ Supabase listo después de', i * interval, 'ms');
      return window.supabase;
    }
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  throw new Error('❌ Supabase no se cargó después de ' + (maxAttempts * interval) + 'ms');
}

// Función para verificar admin usando RPC (roles en BD)
async function verificarAdminPorRol(userId) {
  try {
    console.log('🛠️ Verificando admin por rol en BD...');
    
    const { data, error } = await window.supabase
      .rpc('es_usuario_admin', { p_user_id: userId });
    
    if (error) {
      console.error('❌ Error en RPC es_usuario_admin:', error);
      return false;
    }
    
    console.log('✅ Resultado verificación admin:', data);
    return data === true;
    
  } catch (error) {
    console.error('💥 Error en verificación admin:', error);
    return false;
  }
}

// ------------------------- LOGIN PROFESIONAL -------------------------
async function loginUser(event) {
  console.log('🔐 Iniciando proceso de login...');
  if (event) event.preventDefault();
  
  try {
    const supabase = await ensureSupabase();
    
    const email = document.getElementById("email")?.value?.trim();
    const password = document.getElementById("password")?.value;
    
    if (!email || !password) {
      throw new Error("Ingresa email y contraseña");
    }

    console.log('📧 Intentando login para:', email);
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('❌ Error en login:', error);
      throw new Error(error.message);
    }

    console.log('✅ Login exitoso');
    
    if (!data.user) {
      throw new Error("No se pudo obtener información del usuario");
    }

    // Verificar si es admin
    console.log('🎯 Verificando rol de admin...');
    const isAdmin = await verificarAdminPorRol(data.user.id);
    console.log('¿Es admin?:', isAdmin);

    // REDIRIGIR SIN MOSTRAR ALERTAS
    const intended = sessionStorage.getItem('return_to');
    sessionStorage.removeItem('return_to');
    
    if (isAdmin) {
      console.log('🚀 Redirigiendo a panel admin...');
      window.location.href = "./admin/dashboard.html";
    } else if (intended) {
      console.log('📍 Redirigiendo a página intentada:', intended);
      window.location.href = intended;
    } else {
      console.log('🏠 Redirigiendo a página principal');
      window.location.href = "./index.html";
    }

  } catch (err) {
    console.error('💥 Error en login:', err);
    throw err; // Re-lanzar para que lo maneje el formulario
  }
}

// ------------------------ REGISTER PROFESIONAL ------------------------
async function registerUser(event) {
  if (event) event.preventDefault();
  
  try {
    const supabase = await ensureSupabase();
    
    const email = document.getElementById("email")?.value?.trim();
    const password = document.getElementById("password")?.value;
    const fullName = document.getElementById("full_name")?.value?.trim();

    if (!email || !password) {
      alert("❌ Ingresa email y contraseña.");
      return;
    }

    console.log('📝 Registrando nuevo usuario:', email);
    
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName || ''
        }
      }
    });

    if (error) {
      console.error('❌ Error en registro:', error);
      alert("❌ Error: " + error.message);
      return;
    }

    console.log('✅ Registro exitoso, datos:', data);
    
    alert("✅ Cuenta creada. " + (data.user?.confirmed_at ? "Sesión iniciada." : "Revisa tu correo para confirmar."));
    window.location.href = "login.html";

  } catch (err) {
    console.error('💥 Error crítico en registro:', err);
    alert("❌ Error inesperado. Revisa la consola.");
  }
}

// ------------------------ LOGOUT PROFESIONAL ------------------------
async function logout() {
  try {
    const supabase = await ensureSupabase();
    console.log('🚪 Cerrando sesión...');
    
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.warn('⚠️ Error en logout:', error);
    }
    
    localStorage.removeItem('access_token');
    sessionStorage.clear();
    
    console.log('✅ Sesión cerrada, redirigiendo...');
    
    // USAR RUTA ABSOLUTA para evitar problemas de directorio
    const basePath = window.location.origin;
    window.location.href = `${basePath}/index.html`;
    
  } catch (err) {
    console.error('💥 Error en logout:', err);
    const basePath = window.location.origin;
    window.location.href = `${basePath}/index.html`;
  }
}
// ------------------------ VERIFICAR SESIÓN ------------------------
async function checkAuth(redirectToLogin = true) {
  try {
    const supabase = await ensureSupabase();
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      console.warn('⚠️ Error verificando sesión:', error);
      if (redirectToLogin) redirectToLoginPage();
      return null;
    }
    
    if (!session && redirectToLogin) {
      redirectToLoginPage();
      return null;
    }
    
    return session;
  } catch (err) {
    console.error('💥 Error en checkAuth:', err);
    if (redirectToLogin) redirectToLoginPage();
    return null;
  }
}

// Función para verificar admin (para usar en otras páginas)
async function esUsuarioAdmin() {
  try {
    const supabase = await ensureSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) return false;
    
    const { data, error } = await supabase
      .rpc('es_usuario_admin', { p_user_id: user.id });
    
    return !error && data === true;
  } catch (error) {
    console.error('Error verificando admin:', error);
    return false;
  }
}

function redirectToLoginPage() {
  sessionStorage.setItem('return_to', window.location.pathname);
  const basePath = window.location.origin;
  window.location.href = `${basePath}/login.html`;
}
// Exponer funciones globalmente
window.loginUser = loginUser;
window.registerUser = registerUser;
window.logout = logout;
window.checkAuth = checkAuth;
window.esUsuarioAdmin = esUsuarioAdmin;

console.log('✅ auth.js profesional cargado y funciones expuestas');