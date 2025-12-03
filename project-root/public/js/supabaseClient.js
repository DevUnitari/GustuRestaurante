// public/js/supabaseClient.js
// Carga supabase-js desde esm.sh como módulo y crea el cliente.
// Reemplaza YOUR_ANON_KEY_HERE por tu anon public key (no uses service_role).

(async function () {
  const SUPABASE_URL = "https://zuriuswfdxdpxxhsqxwa.supabase.co";
  const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp1cml1c3dmZHhkcHh4aHNxeHdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE4NTk5OTksImV4cCI6MjA3NzQzNTk5OX0.Q4_lJYupUhP5q1uqKpSQJTIao3DOsPt74fahXQhjBiI"; // <-- pega tu anon key aquí

  try {
    // Import dinámico (ESM). esm.sh sirve módulos ESM compatibles con navegadores.
    const mod = await import('https://esm.sh/@supabase/supabase-js@2');
    const { createClient } = mod;
    if (typeof createClient !== 'function') {
      console.error('createClient no disponible en el módulo importado', mod);
      window.supabase = null;
      return;
    }

    const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    // Exponer globalmente para compatibilidad con tu código actual
    window.supabase = client;
    console.info('Supabase client creado y expuesto en window.supabase (esm.sh)');
  } catch (err) {
    console.error('Error al importar/crear Supabase client desde esm.sh:', err);
    window.supabase = null;
  }
})();
