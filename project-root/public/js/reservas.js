// public/js/reservas.js
async function verificarSesion() {
  const { data } = await window.supabase.auth.getUser();
  if (!data?.user) {
    sessionStorage.setItem('return_to', './reserva.html');
    window.location.href = "login.html";
  }
}
verificarSesion();

async function crearReserva(event) {
  event.preventDefault();

  const nombre = document.getElementById("nombre").value;
  const fecha = document.getElementById("fecha").value; // yyyy-mm-dd
  const hora = document.getElementById("hora").value;   // HH:MM
  if (!fecha || !hora) { alert('Selecciona fecha y hora'); return; }

  // construir timestamp ISO (UTC aware)
  const fechaInicio = new Date(`${fecha}T${hora}:00`).toISOString();

  const { data: userData } = await window.supabase.auth.getUser();
  const userId = userData?.user?.id;
  if (!userId) { alert('No hay usuario activo'); return; }

  // duracion por defecto 90 min; ajusta según tu formulario si tienes campo
  const duracion_min = 90;

  const { data, error } = await window.supabase.from("reservas").insert([{
    user_id: userId,
    mesa_id: null,               // null -> asignación automática más tarde / o pedir mesa en el form
    fecha_inicio: fechaInicio,
    duracion_min,
    cantidad_personas: 2,
    status: 'pending'
  }]);

  if (error) {
    alert("Error: " + (error.message || JSON.stringify(error)));
    return;
  }

  alert("Reserva creada con éxito");
  window.location.href = "index.html";
}
window.crearReserva = crearReserva;
