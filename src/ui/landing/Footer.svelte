<script lang="ts">
  import { SOURCE_CODE } from './links';
</script>

<footer>
  <span>Margin</span>
  <span class="sep" aria-hidden="true">·</span>
  <a href={SOURCE_CODE}>Open source on GitHub</a>
  <span class="sep" aria-hidden="true">·</span>
  <span>We never see your PDFs.</span>
</footer>

<style>
  footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 4px 12px;
    padding-top: 24px;
    border-top: 1px solid var(--line);
    color: var(--muted);
    font-size: 14px;
    line-height: 24px;
  }
  footer a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    color: var(--ink);
    text-underline-offset: 3px;
    text-decoration-color: var(--line-strong);
    border-radius: var(--radius-xs);
  }

  @media (hover: hover) {
    footer a:hover {
      text-decoration-color: currentColor;
    }
  }
  @media (max-width: 40rem) {
    footer .sep {
      display: none;
    }
    footer {
      flex-direction: column;
      align-items: center;
    }
  }
</style>
