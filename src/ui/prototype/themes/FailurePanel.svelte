<script lang="ts" module>
  export type Failure = 'none' | 'scan' | 'locked' | 'damaged';
</script>

<script lang="ts">
  // PROTOTYPE, throwaway: what the canvas shows for a paper Margin couldn't turn into a worksheet. Calm, specific, one clear next step.
  import Icon, { type IconName } from './Icon.svelte';

  interface Props {
    kind: Failure;
    name: string;
    pages?: number;
    ready?: number;
    onprimary?: () => void;
    // "Remove from batch", or "Try another rule set" for a paper where Margin found no questions (Q43).
    onsecondary?: () => void;
  }
  let { kind, name, pages = 0, ready = 0, onprimary, onsecondary }: Props = $props();

  const copy: Record<Failure, { icon: IconName; title: string; body: string; primary: string; primaryIcon: IconName; secondary: string }> = {
    none: {
      icon: 'search',
      title: 'Margin couldn’t find questions',
      body: 'None of the text matched the labels in NUS Past Year (Question N). Mark the questions yourself in the editor, or try a rule set that fits this paper.',
      primary: 'Mark questions',
      primaryIcon: 'edit',
      secondary: 'Try another rule set',
    },
    scan: {
      icon: 'scan',
      title: 'This paper is a scan',
      body: 'Its pages are pictures, so there is no text for Margin to read. Mark the questions yourself and Margin adds the working space.',
      primary: 'Mark questions',
      primaryIcon: 'edit',
      secondary: 'Remove from batch',
    },
    locked: {
      icon: 'lock',
      title: 'This PDF has a password',
      body: 'Margin can’t open locked files. Open it in your PDF viewer, save a copy without the password, then add that copy here.',
      primary: 'Add the unlocked copy',
      primaryIcon: 'file-plus',
      secondary: 'Remove from batch',
    },
    damaged: {
      icon: 'file-broken',
      title: 'This PDF is damaged',
      body: 'Part of the file is missing, often because a download stopped early. Download it again, then add the new copy here.',
      primary: 'Add a new copy',
      primaryIcon: 'file-plus',
      secondary: 'Remove from batch',
    },
  };
  const c = $derived(copy[kind]);
  const canPreview = $derived(kind === 'none' || kind === 'scan');
</script>

<div class="wrap">
  <div class="card" role="region" aria-label="Couldn’t make a worksheet">
    <div class="art" aria-hidden="true">
      <span class="sheet back"></span>
      <span class="sheet front" class:scan={kind === 'scan'} class:locked={kind === 'locked'} class:torn={kind === 'damaged'}></span>
      <span class="badge"><Icon name={c.icon} size={20} /></span>
    </div>
    <p class="file">{name}</p>
    <h2>{c.title}</h2>
    <p class="body">{c.body}</p>
    <div class="actions">
      <button class="btn" class:needs-editor={canPreview} onclick={onprimary}><Icon name={c.primaryIcon} size={18} />{c.primary}</button>
      {#if canPreview}
        <p class="phone-note"><Icon name="monitor" size={16} />Marking questions needs a tablet or computer.</p>
      {/if}
      <button class="btn ghost" onclick={onsecondary}>{c.secondary}</button>
    </div>
    <p class="foot">
      {#if canPreview}
        {pages} pages · the other {ready} papers are ready to download
      {:else}
        The other {ready} papers are ready to download
      {/if}
    </p>
  </div>
</div>

<style>
  .wrap {
    min-height: 100%;
    display: grid;
    place-items: center;
    padding: 24px 0 48px;
    box-sizing: border-box;
  }
  .card {
    width: min(32rem, 100%);
    padding: 40px 40px 28px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    box-shadow: var(--e2);
    text-align: center;
    box-sizing: border-box;
  }
  .art {
    position: relative;
    width: 76px;
    height: 88px;
    margin: 0 auto 20px;
  }
  .sheet {
    position: absolute;
    width: 56px;
    height: 72px;
    border-radius: 4px;
    background: var(--paper);
    box-shadow: var(--e1), 0 0 0 1px rgb(60 45 20 / 0.08);
  }
  .back {
    left: 2px;
    top: 4px;
    transform: rotate(-7deg);
  }
  .front {
    left: 12px;
    top: 0;
    background:
      repeating-linear-gradient(to bottom, var(--line-strong) 0 2px, transparent 2px 8px) 10px 14px / 36px 34px no-repeat,
      var(--paper);
  }
  .front.scan {
    background:
      repeating-linear-gradient(to bottom, #b9b09d 0 2px, transparent 2px 8px) 10px 14px / 36px 34px no-repeat,
      linear-gradient(170deg, #efe8da, #e2d9c6);
    filter: blur(0.3px);
  }
  .front.locked {
    background:
      repeating-linear-gradient(to bottom, var(--line) 0 2px, transparent 2px 8px) 10px 14px / 36px 34px no-repeat,
      var(--paper);
  }
  .front.torn {
    clip-path: polygon(0 0, 100% 0, 100% 62%, 82% 70%, 64% 60%, 44% 72%, 24% 62%, 0 70%);
  }
  .badge {
    position: absolute;
    right: -4px;
    bottom: 0;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--raised);
    color: var(--ink);
    box-shadow: var(--e2), 0 0 0 1px var(--line);
  }
  .file {
    margin: 0 0 6px;
    font-size: 13px;
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  h2 {
    margin: 0 0 12px;
    font: 500 26px/1.2 var(--font-display);
    letter-spacing: -0.01em;
  }
  .body {
    margin: 0 auto 24px;
    max-width: 26rem;
    font-size: 15px;
    line-height: 1.6;
    color: var(--ink);
  }
  /* One layout for every card: the main action over the second one, both the same width, so no label length can push one under the other unevenly. */
  .actions {
    display: grid;
    grid-template-columns: minmax(0, 18rem);
    justify-content: center;
    gap: 8px;
  }
  .foot {
    margin: 24px -40px 0;
    padding: 16px 24px 0;
    border-top: 1px solid var(--line);
    font-size: 13px;
    color: var(--muted);
  }
  .phone-note {
    display: none;
  }
  @media (max-width: 40rem) {
    .needs-editor {
      display: none;
    }
    .phone-note {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 4px;
      font-size: 14px;
      color: var(--muted);
    }
    .card {
      padding: 32px 20px 20px;
    }
    .foot {
      margin: 20px -20px 0;
    }
    .actions {
      grid-template-columns: minmax(0, 1fr);
    }
    .phone-note {
      justify-content: center;
    }
    h2 {
      font-size: 23px;
    }
  }
</style>
