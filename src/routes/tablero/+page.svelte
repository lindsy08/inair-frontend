<script>
  import { env } from '$env/dynamic/public';

  // Vínculo público de "Publicar en la web": no es un secreto, sirve como respaldo
  const URL_PUBLICA = 'https://app.powerbi.com/view?r=eyJrIjoiYWRhM2JmNGEtNWU1Zi00NzZkLTg1MGMtM2RkZmNmZjk4MjRmIiwidCI6IjFlOWFhYmU4LTY3ZjgtNGYxYy1hMzI5LWE3NTRlOTI0OTlhZSIsImMiOjR9';

  const urlTablero = env.PUBLIC_POWERBI_URL || URL_PUBLICA;
</script>

<svelte:head>
  <title>Tablero | IN-AIR</title>
</svelte:head>

<section class="tablero">
  <h1>Tablero de calidad del aire</h1>
  <p class="nota">Datos agregados de temperatura, humedad y presión. No contiene información personal.</p>

  {#if urlTablero}
    <div class="marco">
      <iframe title="Tablero IN-AIR" src={urlTablero} loading="lazy" allowfullscreen></iframe>
    </div>
  {:else}
    <p class="error">El tablero no está configurado (falta PUBLIC_POWERBI_URL).</p>
  {/if}
</section>

<style>
  .tablero { padding: 1rem; }
  .nota { color: #666; font-size: 0.9rem; margin-bottom: 1rem; }
  .error { color: #b00020; }
  .marco { position: relative; width: 100%; aspect-ratio: 16 / 9; }
  .marco iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
</style>