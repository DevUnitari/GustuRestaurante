// public/js/debug.js - HERRAMIENTAS DE DEPURACIÓN
console.log('🐛 debug.js cargado');

// Función para verificar el estado actual de la sesión
async function debugSession() {
  console.group('🔍 DEPURACIÓN DE SESIÓN');
  
  try {
    if (!window.supabase) {
      console.error('❌ window.supabase NO está disponible');
      return;
    }

    // Verificar sesión
    const { data: sessionData, error: sessionError } = await window.supabase.auth.getSession();
    console.log('📋 Datos de sesión:', sessionData);
    console.log('❌ Error de sesión:', sessionError);

    if (sessionData?.session?.user) {
      const user = sessionData.session.user;
      console.log('👤 Usuario autenticado:', user.email, user.id);
      
      // Verificar perfil
      const { data: profile, error: profileError } = await window.supabase
        .from('profiles')
        .select('role, is_admin, full_name')
        .eq('user_id', user.id)
        .single();
      
      console.log('📊 Perfil:', profile);
      console.log('❌ Error perfil:', profileError);
      
      // Verificar si es admin
      const isAdmin = profile?.is_admin === true || profile?.role === 'admin';
      console.log('🎯 ¿Es admin?:', isAdmin);
      console.log('📍 URL actual:', window.location.href);
      
      if (isAdmin && !window.location.href.includes('/admin/')) {
        console.log('🚀 Debería redirigir a admin...');
      }
    } else {
      console.log('👎 No hay usuario autenticado');
    }
    
  } catch (error) {
    console.error('💥 Error en depuración:', error);
  }
  
  console.groupEnd();
}

// Exponer función globalmente
window.debugSession = debugSession;

// Ejecutar automáticamente después de cargar
setTimeout(debugSession, 1000);