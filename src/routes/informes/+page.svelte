<script>
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { solicitarAPI, origenAPI } from '#lib/services/api.js';

  const ROLES = ['Administrador', 'Técnico'];
  const TAMANO = 20;

  const fechaISO = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  let usuario = $state(null);
  let filtros = $state({
    fecha_inicio: fechaISO(new Date(Date.now() - 7 * 86400000)),
    fecha_fin: fechaISO(new Date()),
    sede: '', salon: '', variable: ''
  });
  let opciones = $state({ sedes: [], salones: [], variables: [] });
  let filas = $state([]);
  let total = $state(0);
  let pagina = $state(1);
  let cargando = $state(false);
  let error = $state('');
  let aviso = $state('');
  let destinatario = $state('');
  let formatoCorreo = $state('pdf');

  let totalPaginas = $derived(Math.max(1, Math.ceil(total / TAMANO)));
  let permitido = $derived(!!usuario && ROLES.includes(usuario.rol));

  function parametros(extra = {}) {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...filtros, ...extra })) {
      if (v !== '' && v !== null && v !== undefined) p.append(k, v);
    }
    return p.toString();
  }

  async function cargarOpciones() {
    try {
      opciones = await solicitarAPI('/reportes/opciones');
    } catch (e) {
      error = e.message;
    }
  }

  async function buscar(nuevaPagina = 1) {
    error = ''; aviso = ''; cargando = true;
    try {
      const datos = await solicitarAPI(`/reportes/lecturas?${parametros({ pagina: nuevaPagina, tamano: TAMANO })}`);
      filas = datos.filas;
      total = datos.total;
      pagina = nuevaPagina;
    } catch (e) {
      error = e.message; filas = []; total = 0;
    } finally {
      cargando = false;
    }
  }

  async function descargar(tipo) {
    error = ''; aviso = ''; cargando = true;
    try {
      const res = await fetch(`${origenAPI()}/reportes/lecturas/${tipo}?${parametros()}`, {
        headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` }
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(typeof e.detail === 'string' ? e.detail : `Error ${res.status}`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = tipo === 'pdf' ? 'reporte_lecturas.pdf' : 'reporte_lecturas.xlsx';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      error = e.message;
    } finally {
      cargando = false;
    }
  }

  async function enviarCorreo() {
    error = ''; aviso = '';
    if (!destinatario.includes('@')) { error = 'Escribe un correo válido'; return; }
    cargando = true;
    try {
      const r = await solicitarAPI(`/reportes/lecturas/enviar?${parametros()}`, {
        method: 'POST',
        body: JSON.stringify({ destinatario, formato: formatoCorreo })
      });
      aviso = r.mensaje;
    } catch (e) {
      error = e.message;
    } finally {
      cargando = false;
    }
  }

  const verFecha = (f) => new Date(f).toLocaleString('es-CO');

  onMount(async () => {
    const token = sessionStorage.getItem('token');
    const guardado = sessionStorage.getItem('usuario');
    if (!token || !guardado) { goto('/login'); return; }
    try { usuario = JSON.parse(guardado); } catch { goto('/login'); return; }
    if (permitido) {
      await cargarOpciones();
      await buscar(1);
    }
  });
</script>

<svelte:head><title>Informes | IN-AIR</title></svelte:head>

<section class="informes">
  <h1>Informes de lecturas</h1>

  {#if !usuario}
    <p>Verificando sesión...</p>
  {:else if !permitido}
    <p class="error">Tu rol ({usuario.rol}) no tiene acceso a los informes.</p>
  {:else}
    <form class="filtros" onsubmit={(e) => { e.preventDefault(); buscar(1); }}>
      <label>Desde <input type="date" bind:value={filtros.fecha_inicio} required /></label>
      <label>Hasta <input type="date" bind:value={filtros.fecha_fin} required /></label>
      <label>Sede
        <select bind:value={filtros.sede}>
          <option value="">Todas</option>
          {#each opciones.sedes as s}<option value={s}>{s}</option>{/each}
        </select>
      </label>
      <label>Salón
        <select bind:value={filtros.salon}>
          <option value="">Todos</option>
          {#each opciones.salones as s}<option value={s}>{s}</option>{/each}
        </select>
      </label>
      <label>Variable
        <select bind:value={filtros.variable}>
          <option value="">Todas</option>
          {#each opciones.variables as v}<option value={v}>{v}</option>{/each}
        </select>
      </label>
      <button type="submit" disabled={cargando}>Buscar</button>
    </form>

    <div class="acciones">
      <button onclick={() => descargar('pdf')} disabled={cargando || total === 0}>Descargar PDF</button>
      <button onclick={() => descargar('excel')} disabled={cargando || total === 0}>Descargar Excel</button>
      <span class="espacio"></span>
      <input type="email" placeholder="correo@destino.com" bind:value={destinatario} />
      <select bind:value={formatoCorreo}>
        <option value="pdf">PDF</option>
        <option value="excel">Excel</option>
      </select>
      <button onclick={enviarCorreo} disabled={cargando || total === 0}>Enviar por correo</button>
    </div>

    {#if error}<p class="error">{error}</p>{/if}
    {#if aviso}<p class="aviso">{aviso}</p>{/if}
    {#if cargando}<p>Cargando…</p>{/if}

    <p class="resumen">{total} registros encontrados</p>

    <div class="tabla">
      <table>
        <thead>
          <tr><th>Sede</th><th>Salón</th><th>Dispositivo</th><th>Variable</th><th>Valor</th><th>Unidad</th><th>Fecha y hora</th></tr>
        </thead>
        <tbody>
          {#each filas as f}
            <tr>
              <td>{f.sede}</td><td>{f.salon}</td><td>{f.dispositivo}</td><td>{f.variable}</td>
              <td class="num">{f.valor}</td><td>{f.unidad}</td><td>{verFecha(f.fecha_hora)}</td>
            </tr>
          {:else}
            <tr><td colspan="7" class="vacio">Sin resultados</td></tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="paginacion">
      <button onclick={() => buscar(pagina - 1)} disabled={pagina <= 1 || cargando}>Anterior</button>
      <span>Página {pagina} de {totalPaginas}</span>
      <button onclick={() => buscar(pagina + 1)} disabled={pagina >= totalPaginas || cargando}>Siguiente</button>
    </div>
  {/if}
</section>

<style>
  .informes { padding: 1rem; }
  .filtros, .acciones { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: end; margin-bottom: 1rem; }
  .filtros label { display: flex; flex-direction: column; font-size: 0.85rem; gap: 0.25rem; }
  input, select, button { padding: 0.45rem 0.6rem; border-radius: 6px; border: 1px solid #ccc; }
  button { background: #1e3a8a; color: #fff; border: none; cursor: pointer; }
  button:disabled { opacity: 0.5; cursor: not-allowed; }
  .espacio { flex: 1; }
  .error { color: #b00020; }
  .aviso { color: #1b7a3a; }
  .resumen { font-size: 0.9rem; color: #555; }
  .tabla { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
  th { background: #1e3a8a; color: #fff; text-align: left; padding: 0.5rem; }
  td { padding: 0.45rem 0.5rem; border-bottom: 1px solid #e5e5e5; }
  tbody tr:nth-child(even) { background: #eef3f8; }
  .num { text-align: right; }
  .vacio { text-align: center; color: #777; }
  .paginacion { display: flex; gap: 1rem; align-items: center; justify-content: center; margin-top: 1rem; }
</style>