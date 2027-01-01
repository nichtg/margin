<script lang="ts">
  import { PHONE_HERO_VARIANTS, phoneHeroVariant, type PhoneHeroVariant } from './phoneHeroPrototype';

  const variants = Object.keys(PHONE_HERO_VARIANTS) as PhoneHeroVariant[];
</script>

<div class="switcher" role="group" aria-label="Prototype variant">
  <span class="name">Prototype: {PHONE_HERO_VARIANTS[$phoneHeroVariant]}</span>
  {#each variants as variant (variant)}
    <button type="button" aria-pressed={$phoneHeroVariant === variant} onclick={() => ($phoneHeroVariant = variant)}>{variant}</button>
  {/each}
</div>

<style>
  .switcher {
    display: none;
  }
  @media (max-width: 52rem) {
    .switcher {
      position: sticky;
      top: 72px;
      z-index: 5;
      display: flex;
      align-items: center;
      gap: 6px;
      height: 52px;
      margin-inline: -32px;
      padding-inline: 32px;
      background: #284b63;
      color: #fff;
      font: 500 13px/1 var(--font-ui);
    }
    .name {
      flex: 1;
    }
    button {
      width: 52px;
      height: 44px;
      min-height: 0;
      padding: 0;
      border: 1px solid #ffffff66;
      background: transparent;
      box-shadow: none;
      color: #fff;
      font: 600 15px/1 var(--font-ui);
    }
    button[aria-pressed='true'] {
      background: #fff;
      color: #284b63;
    }
  }
  @media (max-width: 40rem) {
    .switcher {
      top: 64px;
      margin-inline: -20px;
      padding-inline: 20px;
    }
  }
</style>
