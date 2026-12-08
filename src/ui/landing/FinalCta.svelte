<script lang="ts">
  import Icon from '../Icon.svelte';
  import { FINAL_CTA_ID, TOOL } from './links';
  import { reveal } from './reveal';
</script>

<section class="final" aria-labelledby="final-title" use:reveal>
  <h2 id="final-title">Your next paper, with room to think.</h2>
  <a class="btn" id={FINAL_CTA_ID} href={TOOL}>Make a worksheet <Icon name="arrow-right" size={18} /></a>
</section>

<style>
  .final {
    margin-top: 64px;
    padding: 64px 24px 72px;
    text-align: center;
  }
  .final h2 {
    margin-bottom: 32px;
  }

  @media (max-width: 40rem) {
    .final {
      padding: 48px 0;
    }
    .final .btn {
      width: 100%;
    }
  }
</style>
