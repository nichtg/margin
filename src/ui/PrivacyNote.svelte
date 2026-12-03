<script lang="ts">
  // The privacy statement shown on the main page. Keep it true: it rests on
  // ADR 0001 (all processing in the browser) and ADR 0002 (what may leave the device).
</script>

<section class="privacy" aria-label="Privacy">
  <p>
    <strong>Your PDFs never leave your device.</strong>
    Margin builds Worksheets right here in your browser, and nothing is kept after processing.
  </p>
  <p class="small">
    Margin counts page views with Cloudflare Web Analytics, which uses no cookies.
    Nothing about your files or Rule Sets is recorded or sent.
  </p>
</section>

<style>
  .privacy {
    margin: 1rem 0;
    padding: 0.75rem 1rem;
    border-left: 4px solid #2a6df4;
    background: #eef3fe;
    border-radius: 4px;
  }
  .privacy p {
    margin: 0.25rem 0;
  }
  .small {
    font-size: 0.875rem;
    color: #444;
  }
</style>
