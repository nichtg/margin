<script lang="ts">
  import { centreInk } from './centreInk';
  import { TOOL } from './links';
</script>

<header class="nav">
  <a class="brand" href="#top"><span class="mark" aria-hidden="true"><span class="glyph" use:centreInk>M</span></span>Margin</a>
  <nav aria-label="Main">
    <a href="#features">Features</a>
    <a href="#editor">Editor</a>
    <a href="#faq">FAQ</a>
    <a class="btn small" href={TOOL}>Open Margin</a>
  </nav>
</header>

<style>
  .nav {
    position: sticky;
    top: 0;
    z-index: 5;
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 72px;
    background: color-mix(in srgb, var(--bg) 88%, transparent);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--line);
  }
  .brand {
    height: 44px;
    font: 600 20px/1 var(--font-display);
    color: var(--ink);
    text-decoration: none;
    display: flex;
    gap: 12px;
    align-items: center;
    border-radius: var(--radius-xs);
  }
  .mark {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    background: linear-gradient(to right, var(--accent-hover) 3px, var(--accent) 3px);
    color: var(--accent-ink);
    border-radius: 4px 9px 9px 4px;
    font-size: 17px;
    line-height: 32px;
  }
  nav {
    display: flex;
    gap: 8px;
    align-items: center;
  }
  nav a:not(.btn) {
    color: var(--muted);
    text-decoration: none;
    font-size: 14px;
    line-height: 36px;
    padding: 0 12px;
    border-radius: var(--radius-xs);
    transition: color var(--fast);
  }
  nav .btn {
    margin-left: 8px;
    color: var(--accent-ink);
    line-height: 1;
  }

  @media (hover: hover) {
    nav a:not(.btn):hover {
      color: var(--ink);
    }
  }
  @media (max-width: 40rem) {
    .nav {
      height: 64px;
    }
    nav a:not(.btn) {
      display: none;
    }
  }
</style>
