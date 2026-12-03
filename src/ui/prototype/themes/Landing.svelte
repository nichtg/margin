<script lang="ts">
  // PROTOTYPE, throwaway: the landing page at "/".
  import MockPage from './MockPage.svelte';

  let { onstart }: { onstart: () => void } = $props();

  const features = [
    { n: 'I', title: 'Space under every Question', body: 'Margin finds each Question and Sub-part and leaves room to work right beneath it. No more scribbling in the gaps.' },
    { n: 'II', title: 'Your PDFs never leave your device', body: 'Everything happens in your browser. Nothing is uploaded, nothing is kept, no account needed.' },
    { n: 'III', title: 'A whole semester at once', body: 'Drop up to 100 papers in one Batch and download every Worksheet as a single ZIP.' },
    { n: 'IV', title: 'Tuned to your course', body: "Rule Sets teach Margin how your school's papers look. Share one with classmates in a link." },
  ];
</script>

<div class="landing">
  <header class="nav">
    <div class="brand"><span class="mark">M</span> Margin</div>
    <nav>
      <a href="#features">Features</a>
      <a href="#how">How it works</a>
      <button class="btn small" onclick={onstart}>Open Margin</button>
    </nav>
  </header>

  <section class="hero">
    <div class="copy">
      <p class="label">For past-year papers &amp; tutorial sheets</p>
      <h1>Room to think,<br />under every Question.</h1>
      <p class="lede">
        Margin turns any past-year paper into a Worksheet with Working Space beneath each Question, ready to print or annotate on your tablet.
      </p>
      <div class="cta">
        <button class="btn" onclick={onstart}>Make a Worksheet →</button>
        <span class="private">Free · No sign-up · Runs in your browser</span>
      </div>
    </div>
    <figure class="beforeafter">
      <div class="col">
        <MockPage mode="source" />
        <div class="label cap">Source PDF</div>
      </div>
      <div class="arrow">→</div>
      <div class="col">
        <MockPage mode="worksheet" />
        <div class="label cap">Worksheet</div>
      </div>
    </figure>
  </section>

  <section id="features" class="features">
    {#each features as f (f.n)}
      <article>
        <span class="num">{f.n}</span>
        <h3>{f.title}</h3>
        <p>{f.body}</p>
      </article>
    {/each}
  </section>

  <section id="how" class="how">
    <h2>Three steps. About ten seconds.</h2>
    <ol>
      <li><strong>Drop your PDFs.</strong> One paper or a whole folder.</li>
      <li><strong>Check the split.</strong> Optional: fix any Question Margin got wrong.</li>
      <li><strong>Download.</strong> Print it, or open it on your tablet.</li>
    </ol>
    <button class="btn" onclick={onstart}>Make a Worksheet →</button>
  </section>

  <footer>Margin · Open source · Your files stay on your device.</footer>
</div>

<style>
  .landing {
    max-width: 72rem;
    margin: 0 auto;
    padding: 0 32px 96px;
  }
  .nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px 0;
    border-bottom: 1px solid var(--line);
  }
  .brand {
    font: var(--display-weight) 20px var(--font-display);
    display: flex;
    gap: 10px;
    align-items: center;
  }
  .mark {
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    background: var(--accent);
    color: var(--accent-ink);
    border-radius: var(--radius-sm);
    font-size: 16px;
  }
  nav {
    display: flex;
    gap: 24px;
    align-items: center;
  }
  nav a {
    color: var(--muted);
    text-decoration: none;
    font-size: 14px;
  }
  .hero {
    display: grid;
    grid-template-columns: 1fr 1.1fr;
    gap: 64px;
    align-items: center;
    padding: 88px 0 72px;
  }
  h1 {
    font: var(--display-weight) clamp(36px, 5vw, 56px) / 1.05 var(--font-display);
    letter-spacing: -0.02em;
    margin: 12px 0 20px;
  }
  .lede {
    font-size: 18px;
    line-height: 1.55;
    color: var(--muted);
    max-width: 30rem;
  }
  .cta {
    display: flex;
    gap: 16px;
    align-items: center;
    margin-top: 28px;
    flex-wrap: wrap;
  }
  .private {
    font-size: 13px;
    color: var(--muted);
  }
  .beforeafter {
    margin: 0;
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .col {
    flex: 1;
    text-align: center;
  }
  .col .cap {
    margin-top: 10px;
  }
  .arrow {
    color: var(--muted);
    font-size: 22px;
  }
  .features {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 24px;
    padding: 48px 0;
    border-top: 1px solid var(--line);
  }
  .num {
    font: italic 15px var(--font-display);
    color: var(--accent);
  }
  h3 {
    font: var(--display-weight) 19px/1.3 var(--font-display);
    margin: 8px 0;
  }
  article p {
    color: var(--muted);
    line-height: 1.55;
    font-size: 15px;
    margin: 0;
  }
  .how {
    padding: 56px 48px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    text-align: center;
  }
  h2 {
    font: var(--display-weight) 30px var(--font-display);
    margin: 0 0 24px;
  }
  ol {
    display: flex;
    justify-content: center;
    gap: 40px;
    padding: 0;
    margin: 0 0 32px;
    list-style-position: inside;
    color: var(--muted);
  }
  ol strong {
    color: var(--ink);
  }
  footer {
    margin-top: 64px;
    color: var(--muted);
    font-size: 13px;
    text-align: center;
  }

  /* Theme B: academic touches. Double rule under the masthead, centred hero, numbered sections set like a paper. */
  :global(:root[data-theme='B']) .nav {
    border-bottom: 3px double var(--ink);
  }
  :global(:root[data-theme='B']) .features {
    border-top: 1px solid var(--ink);
  }
  :global(:root[data-theme='B']) .features article {
    border-left: 1px solid var(--line);
    padding-left: 16px;
  }
  :global(:root[data-theme='B']) .how {
    border: 0;
    border-top: 1px solid var(--ink);
    border-bottom: 1px solid var(--ink);
  }
  :global(:root[data-theme='B']) h1 {
    font-style: italic;
  }

  @media (max-width: 52rem) {
    .hero,
    .features {
      grid-template-columns: 1fr;
    }
    ol {
      flex-direction: column;
      gap: 8px;
    }
  }
</style>
